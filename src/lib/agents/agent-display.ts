/**
 * Human-readable agent labels — safe for lib/ and server; no React / icons.
 */

import type { AgentId } from "@/lib/agents/types";

export const AGENT_DISPLAY: Record<
  AgentId,
  { displayName: string; roleLabel: string }
> = {
  workspace: { displayName: "Workspace", roleLabel: "Coordination" },
  onboarding: { displayName: "Onboarding", roleLabel: "Your setup" },
  programme: { displayName: "Programme", roleLabel: "Programmes" },
};

export function agentDisplayName(agent: AgentId): string {
  return AGENT_DISPLAY[agent]?.displayName ?? agent;
}
