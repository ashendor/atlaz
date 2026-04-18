/**
 * Onboarding Agent — owns buyer/supplier/funder onboarding journeys and activation handoff.
 * Invoked via Workspace Agent handoff when `suggestedWorkspaceMode` is onboarding or activation.
 */

import { Agent } from "@openai/agents";
import type { RunContext } from "@openai/agents";
import { A2UI_RULES_FOR_AGENTS } from "@/lib/agents/prompts/a2ui-rules";
import { ONBOARDING_AGENT_INSTRUCTIONS } from "@/lib/agents/prompts/onboarding";
import { agentTurnOutputSchema } from "@/lib/agents/agent-output-schema";
import { buildOnboardingContextSlice } from "@/lib/agents/context/build-onboarding-context";
import type { WorkspaceAgentRunContext } from "@/lib/agents/types";
import { reloadWorkspaceSnapshotTool } from "@/lib/agents/tools/workspace-tools";
import { getAuthenticatedUserContextTool } from "@/lib/agents/tools/auth-tools";
import {
  getUserOrganisationContextTool,
  getUserProfileTool,
  listOrganisationRolesTool,
  setCurrentRoleContextIfNeededTool,
} from "@/lib/agents/tools/organisation-tools";
import {
  activateParticipationTool,
  getOnboardingStatusTool,
  getOrCreateOnboardingCaseTool,
  saveOnboardingStepDataTool,
  setOnboardingRoleTool,
  validateOnboardingCompletionTool,
} from "@/lib/agents/tools/onboarding-tools";
import { resolveOpenAIChatModel } from "@/lib/integrations/openai-client";

export const onboardingAgent = new Agent<WorkspaceAgentRunContext, typeof agentTurnOutputSchema>({
  name: "Onboarding",
  handoffDescription:
    "Handles onboarding for buyer, supplier, and funder participation types and activation readiness.",
  instructions: async (runContext: RunContext<WorkspaceAgentRunContext>) => {
    const slice = buildOnboardingContextSlice(runContext.context.snapshot);
    return [
      ONBOARDING_AGENT_INSTRUCTIONS,
      A2UI_RULES_FOR_AGENTS,
      "Structured context slice:",
      JSON.stringify(slice, null, 2),
    ].join("\n\n");
  },
  model: process.env.OPENAI_AGENT_MODEL?.trim() || resolveOpenAIChatModel(),
  tools: [
    reloadWorkspaceSnapshotTool,
    getAuthenticatedUserContextTool,
    getUserProfileTool,
    getUserOrganisationContextTool,
    listOrganisationRolesTool,
    setCurrentRoleContextIfNeededTool,
    getOrCreateOnboardingCaseTool,
    getOnboardingStatusTool,
    setOnboardingRoleTool,
    saveOnboardingStepDataTool,
    validateOnboardingCompletionTool,
    activateParticipationTool,
  ],
  outputType: agentTurnOutputSchema,
});
