/**
 * Maps agent turn metadata to workspace header hints (non-authoritative — UI may still use bootstrap).
 */

import type { AgentTurnResponse } from "@/lib/agents/types";

export function toWorkspaceHeaderHints(turn: AgentTurnResponse) {
  return turn.topBar ?? {};
}
