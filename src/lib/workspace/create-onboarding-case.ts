import { createSupplierCase } from "@/lib/tools/supplier-onboarding/case-tools";
import { insertWorkspaceCase } from "@/lib/db/workspace";
import type { WorkspaceEntityType } from "@/types/workspace";

/**
 * Creates a real onboarding journey for the authenticated user.
 * Supplier: existing invoice-discounting case + workspace row with supplier_case_id.
 * Buyer / Funder: workspace row only until those flows are wired to Supabase.
 */
export async function createOnboardingCaseForUser(
  authUserId: string,
  entityType: WorkspaceEntityType,
): Promise<{ workspaceCaseId: string; supplierCaseId?: string }> {
  if (entityType === "supplier") {
    const { caseId } = await createSupplierCase();
    const row = await insertWorkspaceCase(authUserId, "supplier", caseId);
    return { workspaceCaseId: row.id, supplierCaseId: caseId };
  }

  const row = await insertWorkspaceCase(authUserId, entityType, null);
  return { workspaceCaseId: row.id };
}
