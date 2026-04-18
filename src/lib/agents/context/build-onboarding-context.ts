/**
 * Narrow view of workspace snapshot for the Onboarding specialist — keeps prompts focused
 * on buyer/supplier/funder journeys without programme execution noise.
 */

import type { WorkspaceAgentSnapshot } from "@/lib/agents/types";

export type OnboardingAgentContextSlice = Pick<
  WorkspaceAgentSnapshot,
  | "suggestedWorkspaceMode"
  | "legacyMode"
  | "macroState"
  | "organisation"
  | "participations"
  | "workspaceCase"
  | "profile"
>;

export function buildOnboardingContextSlice(
  snapshot: WorkspaceAgentSnapshot,
): OnboardingAgentContextSlice {
  return {
    suggestedWorkspaceMode: snapshot.suggestedWorkspaceMode,
    legacyMode: snapshot.legacyMode,
    macroState: snapshot.macroState,
    organisation: snapshot.organisation,
    participations: snapshot.participations,
    workspaceCase: snapshot.workspaceCase,
    profile: snapshot.profile,
  };
}
