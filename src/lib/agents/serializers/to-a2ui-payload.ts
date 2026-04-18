/**
 * Validates agent-emitted A2UI blocks before they reach the renderer.
 * Keeps malformed model output from breaking the right panel.
 */

import { parseA2UIPayload } from "@/lib/a2ui/schema";
import type { A2UIBlock } from "@/lib/a2ui/schema";
import type { AgentTurnResponse } from "@/lib/agents/types";

export function toA2UIPayload(turn: AgentTurnResponse): A2UIBlock[] {
  if (!turn.a2ui?.length) return [];
  return parseA2UIPayload(turn.a2ui);
}
