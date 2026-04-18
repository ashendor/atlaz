/**
 * Builds the structured `WorkspaceAgentSnapshot` used by all three agents.
 * Agents reason over this object — not ad-hoc UI strings — so behaviour stays deterministic
 * and testable at the tool boundary.
 */

import { resolveEinvoicingActingRole } from "@/lib/einvoicing/acting-role";
import { loadWorkspaceBootstrapStateForUser } from "@/lib/workspace/load-workspace-bootstrap-state";
import type { WorkspaceMode } from "@/types/workspace";
import type { AgentWorkspaceMode, WorkspaceAgentSnapshot, WorkspaceAgentRunContext } from "@/lib/agents/types";

function deriveSuggestedMode(input: {
  authenticated: boolean;
  legacyMode: WorkspaceMode | "unauthenticated";
  activeProgramme: WorkspaceAgentSnapshot["activeProgramme"];
  workspaceCase: WorkspaceAgentSnapshot["workspaceCase"];
  participations: WorkspaceAgentSnapshot["participations"];
}): AgentWorkspaceMode {
  if (!input.authenticated || input.legacyMode === "unauthenticated") {
    return "access";
  }
  if (input.activeProgramme?.programme_type === "einvoicing") {
    return "einvoicing";
  }
  if (
    input.legacyMode === "authenticated_no_case" ||
    input.workspaceCase?.status === "active"
  ) {
    return "onboarding";
  }
  /** Post-onboarding: ready for programmes (activation copy can still appear in agent text). */
  if (input.legacyMode === "onboarding_complete" && !input.activeProgramme) {
    const hasActive = input.participations.some((p) => p.status === "active");
    if (!hasActive) return "activation";
    return "programme_launcher";
  }
  if (!input.activeProgramme) {
    return "programme_launcher";
  }
  return "programme_launcher";
}

function invoiceSummaryFromRows(
  invoices: WorkspaceAgentSnapshot["invoices"],
): WorkspaceAgentSnapshot["invoiceSummary"] {
  const byStatus: Record<string, number> = {};
  for (const inv of invoices) {
    byStatus[inv.status] = (byStatus[inv.status] ?? 0) + 1;
  }
  const last = invoices[0]?.updated_at ?? invoices[0]?.created_at ?? null;
  return {
    totalCount: invoices.length,
    byStatus,
    lastUpdated: last,
  };
}

export async function buildWorkspaceAgentSnapshot(input: {
  authUserId: string | null;
  email: string | null;
}): Promise<WorkspaceAgentSnapshot> {
  if (!input.authUserId) {
    return {
      authenticated: false,
      userId: null,
      email: input.email,
      legacyMode: "unauthenticated",
      macroState: "access",
      suggestedWorkspaceMode: "access",
      profile: null,
      organisation: null,
      participations: [],
      workspaceCase: null,
      activeProgramme: null,
      invoices: [],
      invoiceSummary: { totalCount: 0, byStatus: {}, lastUpdated: null },
      counterpartyCount: 0,
      einvoicingActingRole: "supplier",
    };
  }

  const boot = await loadWorkspaceBootstrapStateForUser(input.authUserId);
  const acting = resolveEinvoicingActingRole(boot.profile, boot.participations);

  return {
    authenticated: true,
    userId: input.authUserId,
    email: input.email,
    legacyMode: boot.mode,
    macroState: boot.macroState,
    suggestedWorkspaceMode: deriveSuggestedMode({
      authenticated: true,
      legacyMode: boot.mode,
      activeProgramme: boot.activeProgramme,
      workspaceCase: boot.workspaceCase,
      participations: boot.participations,
    }),
    profile: boot.profile,
    organisation: boot.organisation,
    participations: boot.participations,
    workspaceCase: boot.workspaceCase,
    activeProgramme: boot.activeProgramme,
    invoices: boot.invoices,
    invoiceSummary: invoiceSummaryFromRows(boot.invoices),
    counterpartyCount: boot.counterpartyCount,
    einvoicingActingRole: acting,
  };
}

/**
 * Mutable run context: tools call `refreshSnapshot` after writes so the model sees fresh DB truth
 * in the same turn when using `reload_workspace_snapshot`.
 */
export async function createWorkspaceAgentRunContext(
  authUserId: string,
  email: string | null,
): Promise<WorkspaceAgentRunContext> {
  const ctx: WorkspaceAgentRunContext = {
    authUserId,
    snapshot: await buildWorkspaceAgentSnapshot({ authUserId, email }),
    refreshSnapshot: async () => {
      ctx.snapshot = await buildWorkspaceAgentSnapshot({ authUserId, email });
    },
  };
  return ctx;
}
