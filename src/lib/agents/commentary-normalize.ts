/**
 * Normalizes commentary payloads from API / legacy runs into AgentCommentaryMessage.
 * Keeps the client resilient when older turns omit `agent` or use deprecated `sourceAgent` / `milestone`.
 */

import type { AgentCommentaryMessage, AgentId } from "@/lib/agents/types";

const VALID: CommentaryMessageType[] = [
  "thinking",
  "system",
  "guidance",
  "action_prompt",
  "success",
  "error",
];

type CommentaryMessageType = AgentCommentaryMessage["type"];

function coerceType(raw: string | undefined): CommentaryMessageType {
  if (!raw) return "guidance";
  if (raw === "milestone") return "success";
  if (VALID.includes(raw as CommentaryMessageType)) {
    return raw as CommentaryMessageType;
  }
  return "guidance";
}

function coerceAgent(
  m: { agent?: AgentId; sourceAgent?: AgentId | "system" },
): AgentId {
  const a = m.agent ?? (m.sourceAgent === "system" ? undefined : m.sourceAgent);
  if (a === "onboarding" || a === "programme" || a === "workspace") return a;
  return "workspace";
}

export function normalizeCommentaryMessage(
  m: Partial<AgentCommentaryMessage> & {
    sourceAgent?: AgentId | "system";
    agent?: AgentId;
    type?: string;
  },
  fallbackIndex: number,
  turnSource: string,
): AgentCommentaryMessage {
  return {
    id: m.id ?? `msg-${fallbackIndex}-${turnSource}`,
    agent: coerceAgent(m),
    type: coerceType(m.type),
    content: m.content ?? "",
    timestamp: m.timestamp ?? new Date().toISOString(),
    metadata: m.metadata,
    delivery: m.delivery ?? "agent",
  };
}
