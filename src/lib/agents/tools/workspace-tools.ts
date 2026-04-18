/**
 * Cross-cutting tools: refresh snapshot after mutations so the LLM sees current DB state.
 */

import { tool } from "@openai/agents";
import { z } from "zod";
import type { WorkspaceAgentRunContext } from "@/lib/agents/types";

export const reloadWorkspaceSnapshotTool = tool({
  name: "reload_workspace_snapshot",
  description:
    "Reload workspace state from the database after other tools changed data. Returns a compact JSON summary.",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    if (!runContext) return JSON.stringify({ error: "no_context" });
    const ctx = runContext.context as WorkspaceAgentRunContext;
    await ctx.refreshSnapshot();
    return JSON.stringify({
      suggestedWorkspaceMode: ctx.snapshot.suggestedWorkspaceMode,
      legacyMode: ctx.snapshot.legacyMode,
      macroState: ctx.snapshot.macroState,
      hasActiveOnboardingCase: ctx.snapshot.workspaceCase?.status === "active",
      activeProgramme: ctx.snapshot.activeProgramme?.programme_type ?? null,
    });
  },
});
