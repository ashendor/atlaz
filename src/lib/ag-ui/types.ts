import type { A2UIBlock } from "@/lib/a2ui/schema";
import type {
  AgentPhase,
  ConversationMessage,
  ToolActivity,
} from "@/lib/ag-ui/workspace-types";

/**
 * Canonical workspace snapshot produced by AG-UI-style agent events.
 * Replace mock dispatch with the same shape when wiring a real transport.
 */
export type AgentWorkspaceState = {
  runId: string | null;
  /** True while a run is actively streaming (text/tools/ui). */
  isStreaming: boolean;
  messages: ConversationMessage[];
  /** Stable order of tool call IDs for the activity strip */
  toolOrder: string[];
  tools: Record<string, ToolActivity>;
  /** Right-rail A2UI document (ordered blocks). */
  a2uiBlocks: A2UIBlock[];
  /**
   * Agent-controlled visibility for the right rail. Set `true` via `a2ui_rail` or
   * automatically when a non-empty `a2ui_document` arrives; `false` when replaced with empty blocks.
   */
  a2uiRailVisible: boolean;
  /** UX phase pill — driven explicitly or left to scenarios. */
  agentPhase: AgentPhase;
  /** Short status line for the activity strip (server-backed or transport). */
  activitySummary: string | null;
};

/**
 * Domain events — intentionally aligned with @ag-ui/core `EventType` flows
 * (text message stream, tool calls, custom payloads) without importing the
 * full wire schema into the reducer (keeps bundle lean for UI-only mocks).
 *
 * Real integration: map `AGUIEvent` → `AgentDomainEvent` in
 * `ag-ui-bridge.ts` and feed the same reducer.
 */
export type AgentDomainEvent =
  | { kind: "user_message"; message: ConversationMessage }
  | { kind: "run_started"; runId: string }
  | { kind: "run_finished"; runId: string }
  | {
      kind: "text_message_start";
      messageId: string;
      role: "assistant";
    }
  | { kind: "text_message_content"; messageId: string; delta: string }
  | { kind: "text_message_end"; messageId: string }
  | {
      kind: "tool_call_start";
      toolCallId: string;
      toolName: string;
      detail?: string;
    }
  | {
      kind: "tool_call_end";
      toolCallId: string;
      latencyMs?: number;
      status: "completed" | "failed";
      detail?: string;
    }
  | {
      kind: "a2ui_document";
      mode: "replace" | "append";
      blocks: A2UIBlock[];
    }
  /** Explicitly show or hide the A2UI right rail (agent / transport decision). */
  | { kind: "a2ui_rail"; visible: boolean }
  | { kind: "agent_phase"; phase: AgentPhase }
  /**
   * Mirrors AG-UI `ACTIVITY_SNAPSHOT` / tool registry hydration — use when
   * reconnecting or when the server sends a full tool activity picture.
   */
  | {
      kind: "activity_snapshot";
      tools: Record<string, ToolActivity>;
      toolOrder: string[];
    }
  /** System / audit line in the transcript (distinct from user turns). */
  | { kind: "system_message"; message: ConversationMessage }
  /** Human-readable one-liner for the activity strip subtitle. */
  | { kind: "activity_summary"; summary: string | null }
  /**
   * Replace the entire workspace snapshot (e.g. supplier case hydration from Supabase).
   */
  | { kind: "workspace_hydrate"; state: AgentWorkspaceState };

/** One timed step for mock playback (simulates network / model latency). */
export type TimedAgentEvent = {
  delayMs: number;
  event: AgentDomainEvent;
};

/**
 * Pluggable sink — a real AG-UI client subscribes to SSE/WebSocket and calls
 * `dispatch` with mapped domain events. Mocks use the same interface.
 */
export type AgentEventSink = {
  dispatch: (event: AgentDomainEvent) => void;
};

/**
 * Future: transport subscribes to raw AG-UI events and forwards mapped domain events.
 */
export type AgentEventTransport = {
  subscribe: (handler: (event: AgentDomainEvent) => void) => () => void;
};
