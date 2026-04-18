/**
 * Organisation + membership tools (Supabase via service role in DB layer).
 */

import { tool } from "@openai/agents";
import { z } from "zod";
import { getUserProfile } from "@/lib/db/workspace";
import { updateWorkspacePrefs } from "@/lib/db/organisations";
import type { WorkspaceAgentRunContext } from "@/lib/agents/types";

export const getUserProfileTool = tool({
  name: "get_user_profile",
  description: "Load the signed-in user's profile row (name, company, prefs).",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    if (!runContext) return JSON.stringify({ error: "no_context" });
    const uid = (runContext.context as WorkspaceAgentRunContext).authUserId;
    const profile = await getUserProfile(uid);
    return JSON.stringify(profile);
  },
});

export const getUserOrganisationContextTool = tool({
  name: "get_user_organisation_context",
  description: "Return default organisation record for this user (created if missing).",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    if (!runContext) return JSON.stringify({ error: "no_context" });
    const s = (runContext.context as WorkspaceAgentRunContext).snapshot;
    return JSON.stringify({
      organisation: s.organisation,
      counterpartyCount: s.counterpartyCount,
    });
  },
});

export const listOrganisationRolesTool = tool({
  name: "list_organisation_roles",
  description: "List participation roles (buyer/supplier/funder) for the organisation.",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    if (!runContext) return JSON.stringify({ error: "no_context" });
    const s = (runContext.context as WorkspaceAgentRunContext).snapshot;
    return JSON.stringify({ participations: s.participations });
  },
});

export const setCurrentRoleContextIfNeededTool = tool({
  name: "set_current_role_context_if_needed",
  description:
    "Set eInvoicing acting role preference (buyer vs supplier) when the org has both roles and the user needs a clear default.",
  parameters: z.object({
    role: z.enum(["buyer", "supplier"]),
  }),
  strict: true,
  execute: async (input, runContext) => {
    if (!runContext) return JSON.stringify({ error: "no_context" });
    const c = runContext.context as WorkspaceAgentRunContext;
    const uid = c.authUserId;
    await updateWorkspacePrefs(uid, { einvoicing_acting_role: input.role });
    await c.refreshSnapshot();
    return JSON.stringify({ ok: true, einvoicing_acting_role: input.role });
  },
});
