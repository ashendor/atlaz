/**
 * Human-facing labels for dev tooling (mode strip) — keeps API enums stable.
 */

import { agentDisplayName } from "@/lib/agents/agent-display";
import type { AgentId, AgentTurnSource, AgentWorkspaceMode } from "@/lib/agents/types";

/** @deprecated Prefer agentDisplayName(agent) — kept for any legacy callers */
export function commentarySourcePersona(source: AgentId | undefined): string {
  if (!source) return "";
  return agentDisplayName(source);
}

const TURN_SOURCE_DEBUG: Record<AgentTurnSource, string> = {
  llm: "Live model",
  deterministic: "Server path",
  unauthenticated: "Guest session",
};

/** Readable label for turn `source` in dev tooling. */
export function turnSourceDebugLabel(source: AgentTurnSource): string {
  return TURN_SOURCE_DEBUG[source] ?? source;
}

const WORKSPACE_MODE_DISPLAY: Record<AgentWorkspaceMode, string> = {
  access: "Access",
  onboarding: "Onboarding",
  activation: "Activation",
  programme_launcher: "Programme launcher",
  einvoicing: "eInvoicing",
};

/** Mode strip — friendlier than raw enum strings. */
export function workspaceModeDisplayLabel(mode: AgentWorkspaceMode): string {
  return WORKSPACE_MODE_DISPLAY[mode] ?? mode;
}
