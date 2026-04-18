/**
 * Programme Agent — programme launcher + eInvoicing execution.
 * Invoked via Workspace Agent handoff for programme_launcher and einvoicing modes.
 */

import { Agent } from "@openai/agents";
import type { RunContext } from "@openai/agents";
import { A2UI_RULES_FOR_AGENTS } from "@/lib/agents/prompts/a2ui-rules";
import { PROGRAMME_AGENT_INSTRUCTIONS } from "@/lib/agents/prompts/programme";
import { agentTurnOutputSchema } from "@/lib/agents/agent-output-schema";
import { buildProgrammeContextSlice } from "@/lib/agents/context/build-programme-context";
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
  enrolInProgrammeIfNeededTool,
  getAvailableProgrammesTool,
  getEinvoicingReadinessTool,
  getProgrammeStatusTool,
} from "@/lib/agents/tools/programme-tools";
import {
  createInvoiceTool,
  getInvoiceSummaryTool,
  listCounterpartiesTool,
  listInvoicesTool,
} from "@/lib/agents/tools/invoice-tools";
import { resolveOpenAIChatModel } from "@/lib/integrations/openai-client";

export const programmeAgent = new Agent<WorkspaceAgentRunContext, typeof agentTurnOutputSchema>({
  name: "Programme",
  handoffDescription:
    "Handles programme launcher, enrolment, and eInvoicing operational flows.",
  instructions: async (runContext: RunContext<WorkspaceAgentRunContext>) => {
    const slice = buildProgrammeContextSlice(runContext.context.snapshot);
    return [
      PROGRAMME_AGENT_INSTRUCTIONS,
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
    getAvailableProgrammesTool,
    enrolInProgrammeIfNeededTool,
    getProgrammeStatusTool,
    getEinvoicingReadinessTool,
    listCounterpartiesTool,
    createInvoiceTool,
    listInvoicesTool,
    getInvoiceSummaryTool,
  ],
  outputType: agentTurnOutputSchema,
});
