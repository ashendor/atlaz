/**
 * Auth / identity tools — read-only; sign-in itself stays client-side with Supabase Auth.
 */

import { tool } from "@openai/agents";
import { z } from "zod";
import type { WorkspaceAgentRunContext } from "@/lib/agents/types";

export const getAuthenticatedUserContextTool = tool({
  name: "get_authenticated_user_context",
  description: "Returns the authenticated user id and email from the current workspace session.",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    if (!runContext) return JSON.stringify({ error: "no_context" });
    const s = (runContext.context as WorkspaceAgentRunContext).snapshot;
    return JSON.stringify({
      userId: s.userId,
      email: s.email,
      authenticated: s.authenticated,
    });
  },
});
