/**
 * Server-side application of workspace A2UI actions — same behaviour as /api/workspace/* routes
 * so POST /api/agent/run can mutate then return the next agent turn in one request.
 */

import { ensureUserProfile, getActiveWorkspaceCase, getUserProfile } from "@/lib/db/workspace";
import {
  clearActiveProgramme,
  ensureDefaultOrganisation,
  listParticipations,
  setActiveProgramme,
} from "@/lib/db/organisations";
import { createInvoice } from "@/lib/db/einvoicing";
import { resolveEinvoicingActingRole } from "@/lib/einvoicing/acting-role";
import { createOnboardingCaseForUser } from "@/lib/workspace/create-onboarding-case";
import type { ParticipationRoleType, WorkspaceEntityType } from "@/types/workspace";

export type ApplyWorkspaceActionResult =
  | { ok: true }
  | { ok: false; error: string };

/**
 * Maps client A2UI payloads to persistence. Auth-only actions are no-ops here (handled in browser).
 */
export async function applyWorkspaceAction(
  authUserId: string,
  action: unknown,
): Promise<ApplyWorkspaceActionResult> {
  if (!action || typeof action !== "object") {
    return { ok: true };
  }

  const a = action as Record<string, unknown>;
  const type = a.type as string | undefined;

  if (
    type === "workspace_auth_nav" ||
    type === "workspace_auth_submit" ||
    type === "document_upload"
  ) {
    return { ok: true };
  }

  try {
    if (type === "select_entity") {
      const entity = a.entity as WorkspaceEntityType | undefined;
      if (!entity || !["supplier", "buyer", "funder"].includes(entity)) {
        return { ok: false, error: "invalid_entity" };
      }
      const profile = await ensureUserProfile(authUserId);
      const org = await ensureDefaultOrganisation(authUserId, profile);
      await clearActiveProgramme(org.id);
      const existing = await getActiveWorkspaceCase(authUserId);
      if (existing) {
        return { ok: false, error: "active_case_exists" };
      }
      await createOnboardingCaseForUser(authUserId, entity);
      return { ok: true };
    }

    if (type === "product_select") {
      const productId = a.productId as string | undefined;
      if (!productId) return { ok: false, error: "missing_product" };

      const profile = await getUserProfile(authUserId);
      if (!profile) return { ok: false, error: "no_profile" };
      const org = await ensureDefaultOrganisation(authUserId, profile);
      const participations = await listParticipations(org.id);

      if (productId === "einvoicing") {
        const role: ParticipationRoleType = participations.some(
          (p) => p.role_type === "supplier" && p.status === "active",
        )
          ? "supplier"
          : participations.some((p) => p.role_type === "buyer" && p.status === "active")
            ? "buyer"
            : "supplier";
        await setActiveProgramme(org.id, role, "einvoicing");
        return { ok: true };
      }

      if (productId === "invoice_discounting") {
        await clearActiveProgramme(org.id);
        const existing = await getActiveWorkspaceCase(authUserId);
        if (existing) {
          return { ok: false, error: "active_case_exists" };
        }
        await createOnboardingCaseForUser(authUserId, "supplier");
        return { ok: true };
      }

      return { ok: true };
    }

    if (type === "form_submit") {
      const blockId = a.blockId as string | undefined;
      const values = (a.values as Record<string, string | number>) ?? {};

      if (blockId === "back_to_launcher") {
        const profile = await getUserProfile(authUserId);
        if (!profile) return { ok: false, error: "no_profile" };
        const org = await ensureDefaultOrganisation(authUserId, profile);
        await clearActiveProgramme(org.id);
        return { ok: true };
      }

      if (blockId === "einvoicing_invoice_form") {
        const profile = await getUserProfile(authUserId);
        if (!profile) return { ok: false, error: "no_profile" };
        const org = await ensureDefaultOrganisation(authUserId, profile);
        const participations = await listParticipations(org.id);
        const actingRole = resolveEinvoicingActingRole(profile, participations);

        const total =
          typeof values.total_amount === "number"
            ? values.total_amount
            : parseFloat(String(values.total_amount ?? 0)) || 0;
        const amount =
          typeof values.amount === "number"
            ? values.amount
            : parseFloat(String(values.amount ?? 0)) || 0;
        const tax =
          typeof values.tax_amount === "number"
            ? values.tax_amount
            : parseFloat(String(values.tax_amount ?? 0)) || 0;

        const invoiceNumber = String(values.invoice_number ?? "").trim();
        const invoiceDate = String(values.invoice_date ?? "");
        const dueDate = String(values.due_date ?? "");
        if (!invoiceNumber || !invoiceDate || !dueDate) {
          return { ok: false, error: "missing_fields" };
        }

        await createInvoice({
          organisationId: org.id,
          actingRole,
          counterpartyOrganisationId: null,
          invoiceNumber,
          invoiceDate,
          dueDate,
          currency: String(values.currency ?? "USD"),
          amount,
          taxAmount: tax,
          totalAmount: total || amount + tax,
          createdBy: authUserId,
          status: "draft",
        });
        return { ok: true };
      }

      return { ok: true };
    }

    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "apply_failed";
    return { ok: false, error: msg };
  }
}
