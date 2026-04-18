/**
 * Maps bootstrap payload → high-level workspace macro state (single-shell operating model).
 * Not route-based: the shell stays mounted; center + right A2UI swap by state.
 */

import type {
  ProgrammeEnrolmentRow,
  WorkspaceMacroState,
  WorkspaceMode,
  WorkspaceOnboardingCaseRow,
  OrganisationParticipationRow,
  OrganisationRow,
} from "@/types/workspace";

export type BootstrapOrganisationContext = {
  organisation: OrganisationRow | null;
  participations: OrganisationParticipationRow[];
  activeProgramme: ProgrammeEnrolmentRow | null;
};

/**
 * Derive macro stage from legacy `WorkspaceMode` + org + programme focus.
 * `activation` is optional; we mostly use launcher immediately after onboarding completes.
 */
export function resolveWorkspaceMacroState(input: {
  mode: WorkspaceMode;
  organisation: OrganisationRow | null;
  participations: OrganisationParticipationRow[];
  activeProgramme: ProgrammeEnrolmentRow | null;
  workspaceCase: WorkspaceOnboardingCaseRow | null;
}): WorkspaceMacroState {
  if (input.mode === "unauthenticated") return "access";

  if (!input.organisation) return "onboarding";

  const onboardingActive =
    input.workspaceCase?.status === "active" ||
    (input.mode === "onboarding_in_progress" && input.workspaceCase);

  if (onboardingActive) return "onboarding";

  const onboardingDone =
    input.mode === "onboarding_complete" ||
    input.workspaceCase?.status === "completed" ||
    (!input.workspaceCase && input.participations.length > 0);

  if (!onboardingDone && input.mode === "authenticated_no_case") {
    return "onboarding";
  }

  if (input.participations.length === 0) {
    return "onboarding";
  }

  if (!input.activeProgramme) {
    return "programme_launcher";
  }

  return "programme_execution";
}
