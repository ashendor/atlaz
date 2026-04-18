/**
 * Shared server loader for workspace shell state (bootstrap + agent context).
 * Single source of truth for org, participations, onboarding case, programmes, eInvoicing data.
 */

import {
  ensureUserProfile,
  getUserProfile,
  syncWorkspaceCaseIfSupplierProgrammeActive,
} from "@/lib/db/workspace";
import {
  countCounterparties,
  ensureDefaultOrganisation,
  getActiveProgrammeEnrolment,
  listParticipations,
  syncParticipationFromCompletedCase,
} from "@/lib/db/organisations";
import { listInvoicesForOrganisation } from "@/lib/db/einvoicing";
import type { WorkspaceMode } from "@/types/workspace";
import { resolveWorkspaceMacroState } from "@/lib/workspace/resolve-workspace-state";

export type LoadedWorkspaceBootstrapState = Awaited<
  ReturnType<typeof loadWorkspaceBootstrapStateForUser>
>;

/**
 * Loads everything GET /api/workspace/bootstrap returns (except unauthenticated stub).
 */
export async function loadWorkspaceBootstrapStateForUser(authUserId: string) {
  await ensureUserProfile(authUserId);
  const profile = await getUserProfile(authUserId);
  if (!profile) {
    throw new Error("no_profile");
  }

  const organisation = await ensureDefaultOrganisation(authUserId, profile);
  const workspaceCase = await syncWorkspaceCaseIfSupplierProgrammeActive(authUserId);

  if (workspaceCase?.status === "completed") {
    await syncParticipationFromCompletedCase(
      authUserId,
      organisation.id,
      workspaceCase.entity_type,
    );
  }

  const participations = await listParticipations(organisation.id);
  const activeProgramme = await getActiveProgrammeEnrolment(organisation.id);

  let mode: WorkspaceMode = "authenticated_no_case";
  if (workspaceCase) {
    mode =
      workspaceCase.status === "completed"
        ? "onboarding_complete"
        : "onboarding_in_progress";
  }

  const invoices =
    activeProgramme?.programme_type === "einvoicing"
      ? await listInvoicesForOrganisation(organisation.id)
      : [];

  const counterpartyCount = await countCounterparties(organisation.id);

  const macroState = resolveWorkspaceMacroState({
    mode,
    organisation,
    participations,
    activeProgramme,
    workspaceCase,
  });

  return {
    mode,
    profile,
    workspaceCase,
    organisation,
    participations,
    activeProgramme,
    macroState,
    invoices,
    counterpartyCount,
  };
}
