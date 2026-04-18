/**
 * Server-built agent commentary — shared by deterministic serializers and LLM normalization.
 * IDs are generated per message so the client can dedupe appends across turns.
 */

import { randomUUID } from "node:crypto";
import type { AgentCommentaryMessage, AgentId } from "@/lib/agents/types";

export function newCommentaryId(): string {
  return randomUUID();
}

export function agentCommentary(input: {
  type: AgentCommentaryMessage["type"];
  content: string;
  agent: AgentId;
  delivery?: AgentCommentaryMessage["delivery"];
  id?: string;
  metadata?: Record<string, unknown>;
  timestamp?: string;
}): AgentCommentaryMessage {
  return {
    id: input.id ?? newCommentaryId(),
    agent: input.agent,
    type: input.type,
    content: input.content,
    timestamp: input.timestamp ?? new Date().toISOString(),
    metadata: input.metadata,
    delivery: input.delivery ?? "agent",
  };
}

/** Primary headline for legacy `centerMessage` / headers — first guidance or action prompt. */
export function primaryCenterLine(messages: AgentCommentaryMessage[]): string {
  const primary = messages.find(
    (m) => m.type === "guidance" || m.type === "action_prompt",
  );
  return (primary ?? messages[0])?.content?.trim() ?? "";
}

/**
 * When A2UI is present, add explicit action_prompt so the center stream references the right rail
 * (server-side copy — not UI simulation).
 */
export function withRightPanelGuidance(
  messages: AgentCommentaryMessage[],
  hasA2ui: boolean,
  agent: AgentId,
): AgentCommentaryMessage[] {
  if (!hasA2ui) return messages;
  const hint =
    "Complete this step using the panel on the right when you are ready.";
  if (messages.some((m) => m.content.includes("panel on the right"))) {
    return messages;
  }
  return [
    ...messages,
    agentCommentary({
      type: "action_prompt",
      content: hint,
      agent,
      delivery: "agent",
    }),
  ];
}
