import type { AgentDomainEvent, AgentWorkspaceState } from "@/lib/ag-ui/types";

export function reduceAgentWorkspace(
  state: AgentWorkspaceState,
  event: AgentDomainEvent,
): AgentWorkspaceState {
  switch (event.kind) {
    case "user_message":
      return {
        ...state,
        messages: [...state.messages, event.message],
      };
    case "system_message":
      return {
        ...state,
        messages: [...state.messages, event.message],
      };
    case "activity_summary":
      return {
        ...state,
        activitySummary: event.summary,
      };
    case "run_started":
      return {
        ...state,
        runId: event.runId,
        isStreaming: true,
        agentPhase: "thinking",
      };
    case "run_finished":
      return {
        ...state,
        isStreaming: false,
        runId: state.runId === event.runId ? null : state.runId,
        agentPhase: "idle",
      };
    case "agent_phase":
      return { ...state, agentPhase: event.phase };
    case "activity_snapshot":
      return {
        ...state,
        tools: { ...event.tools },
        toolOrder: [...event.toolOrder],
      };
    case "text_message_start": {
      const now = new Date().toISOString();
      const msg = {
        id: event.messageId,
        role: event.role,
        content: "",
        isStreaming: true,
        createdAt: now,
      } as const;
      return {
        ...state,
        messages: [...state.messages, msg],
        agentPhase: "thinking",
      };
    }
    case "text_message_content": {
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.id === event.messageId
            ? { ...m, content: m.content + event.delta, isStreaming: true }
            : m,
        ),
      };
    }
    case "text_message_end": {
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.id === event.messageId ? { ...m, isStreaming: false } : m,
        ),
      };
    }
    case "tool_call_start": {
      const tool: AgentWorkspaceState["tools"][string] = {
        id: event.toolCallId,
        name: event.toolName,
        phase: "running",
        detail: event.detail ?? "Executing…",
      };
      const toolOrder = state.toolOrder.includes(event.toolCallId)
        ? state.toolOrder
        : [...state.toolOrder, event.toolCallId];
      return {
        ...state,
        tools: { ...state.tools, [event.toolCallId]: tool },
        toolOrder,
        agentPhase: "tool_running",
      };
    }
    case "tool_call_end": {
      const prev = state.tools[event.toolCallId];
      if (!prev) return state;
      const next: typeof prev = {
        ...prev,
        phase: event.status === "completed" ? "completed" : "failed",
        latencyMs: event.latencyMs,
        detail: event.detail ?? prev.detail,
      };
      return {
        ...state,
        tools: { ...state.tools, [event.toolCallId]: next },
        agentPhase:
          event.status === "completed" ? "tool_completed" : state.agentPhase,
      };
    }
    case "a2ui_document": {
      const blocks =
        event.mode === "append"
          ? [...state.a2uiBlocks, ...event.blocks]
          : [...event.blocks];
      const a2uiRailVisible =
        blocks.length > 0
          ? true
          : event.mode === "replace"
            ? false
            : state.a2uiRailVisible;
      return { ...state, a2uiBlocks: blocks, a2uiRailVisible };
    }
    case "a2ui_rail":
      return { ...state, a2uiRailVisible: event.visible };
    case "workspace_hydrate":
      return event.state;
    default: {
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}
