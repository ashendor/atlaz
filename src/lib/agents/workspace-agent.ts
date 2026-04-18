/**
 * Workspace Agent — orchestrator and traffic controller.
 * Delegates to Onboarding or Programme agents via SDK handoffs; prompts stay server-side only.
 *
 * AG-UI streaming: swap `run` for a streaming runner later; the same `AgentTurnResponse` envelope applies.
 */

import { Agent, handoff } from "@openai/agents";
import { WORKSPACE_AGENT_INSTRUCTIONS } from "@/lib/agents/prompts/workspace";
import { A2UI_RULES_FOR_AGENTS } from "@/lib/agents/prompts/a2ui-rules";
import { agentTurnOutputSchema } from "@/lib/agents/agent-output-schema";
import type { WorkspaceAgentRunContext } from "@/lib/agents/types";
import { onboardingAgent } from "@/lib/agents/onboarding-agent";
import { programmeAgent } from "@/lib/agents/programme-agent";
import { reloadWorkspaceSnapshotTool } from "@/lib/agents/tools/workspace-tools";
import { getAuthenticatedUserContextTool } from "@/lib/agents/tools/auth-tools";
import {
  getUserOrganisationContextTool,
  getUserProfileTool,
  listOrganisationRolesTool,
} from "@/lib/agents/tools/organisation-tools";
import { resolveOpenAIChatModel } from "@/lib/integrations/openai-client";

export const workspaceAgent = new Agent<WorkspaceAgentRunContext, typeof agentTurnOutputSchema>({
  name: "Workspace",
  handoffDescription:
    "Orchestrates the ATLAZ workspace, routes to onboarding or programme specialists via handoffs.",
  instructions: [WORKSPACE_AGENT_INSTRUCTIONS, A2UI_RULES_FOR_AGENTS].join("\n\n"),
  model: process.env.OPENAI_AGENT_MODEL?.trim() || resolveOpenAIChatModel(),
  tools: [
    reloadWorkspaceSnapshotTool,
    getAuthenticatedUserContextTool,
    getUserProfileTool,
    getUserOrganisationContextTool,
    listOrganisationRolesTool,
  ],
  handoffs: [
    handoff(onboardingAgent, {
      toolDescriptionOverride:
        "Hand off to the Onboarding Agent for role selection, onboarding steps, and activation readiness.",
      isEnabled: async ({ runContext }) => {
        const m = runContext.context.snapshot.suggestedWorkspaceMode;
        return m === "onboarding" || m === "activation";
      },
    }),
    handoff(programmeAgent, {
      toolDescriptionOverride:
        "Hand off to the Programme Agent for programme launcher and eInvoicing execution.",
      isEnabled: async ({ runContext }) => {
        const m = runContext.context.snapshot.suggestedWorkspaceMode;
        return m === "programme_launcher" || m === "einvoicing";
      },
    }),
  ],
  outputType: agentTurnOutputSchema,
});
