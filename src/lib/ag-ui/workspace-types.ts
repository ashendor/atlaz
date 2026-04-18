/**
 * Shared workspace model types (AG-UI reducer, activity strip, transcript).
 * Kept separate from demo seed data.
 */
export type AgentPhase =
  | "idle"
  | "thinking"
  | "tool_running"
  | "tool_completed";

export type ConversationMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  /** Simulated stream state for layout */
  isStreaming?: boolean;
  createdAt: string;
};

export type ToolActivity = {
  id: string;
  name: string;
  phase: "queued" | "running" | "completed" | "failed";
  latencyMs?: number;
  detail: string;
};
