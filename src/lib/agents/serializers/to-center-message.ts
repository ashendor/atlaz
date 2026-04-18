/**
 * Normalize center panel copy — single string, no HTML.
 */

import { primaryCenterLine } from "@/lib/agents/commentary";
import type { AgentTurnResponse } from "@/lib/agents/types";

export function toCenterMessage(turn: AgentTurnResponse): string {
  const fromStream = primaryCenterLine(turn.commentary).trim();
  return fromStream || turn.centerMessage?.trim() || "";
}
