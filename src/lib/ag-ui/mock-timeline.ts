import type { A2UIBlock } from "@/lib/a2ui/schema";
import type { TimedAgentEvent } from "@/lib/ag-ui/types";
import type { ConversationMessage } from "@/lib/ag-ui/workspace-types";

const ASSISTANT_REPLY =
  "Acknowledged. Eligibility clears the facility corridor; limit adjustment staged with approval packet on the right rail. In production, TEXT_MESSAGE_CONTENT streams from your AG-UI transport.";

function chunkText(s: string, max = 18): string[] {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i += max) {
    parts.push(s.slice(i, i + max));
  }
  return parts.length ? parts : [s];
}

/**
 * Simulates one user turn: user message → run → tools → streamed assistant
 * tokens → A2UI payloads. Playback uses the same `AgentDomainEvent` reducer as
 * a future real transport will drive.
 */
export function buildUserMessageTurnTimeline(params: {
  userText: string;
  runId: string;
  assistantMessageId: string;
}): TimedAgentEvent[] {
  const userMsg: ConversationMessage = {
    id: `u_${params.runId}`,
    role: "user",
    content: params.userText,
    createdAt: new Date().toISOString(),
  };

  const statusBlock: A2UIBlock = {
    kind: "status_panel",
    id: "live_status",
    title: "Program run",
    subtitle: "SCF desk preview",
    metrics: [
      { label: "Run", value: params.runId.slice(-8), hint: "correlation" },
      { label: "Rail", value: "A2UI", trend: "neutral" },
      { label: "Transport", value: "mock", trend: "up" },
    ],
  };

  const summaryBlock: A2UIBlock = {
    kind: "summary",
    id: "sum_stream",
    headline: "Event stream",
    bullets: [
      "TEXT_MESSAGE_* updates the program desk transcript.",
      "a2ui_document hydrates eligibility, KYC, and approval blocks on the right.",
      "TOOL_CALL_* feeds the activity strip — facility, risk, funding steps.",
    ],
    footnote: "Point your SSE parser at the same dispatch() for production.",
  };

  const steps: TimedAgentEvent[] = [
    { delayMs: 0, event: { kind: "user_message", message: userMsg } },
    { delayMs: 20, event: { kind: "run_started", runId: params.runId } },
    {
      delayMs: 40,
      event: {
        kind: "tool_call_start",
        toolCallId: "stream_t1",
        toolName: "scf.orchestrator.preflight",
        detail: "Validating run context…",
      },
    },
    {
      delayMs: 30,
      event: {
        kind: "a2ui_document",
        mode: "replace",
        blocks: [statusBlock],
      },
    },
    {
      delayMs: 120,
      event: {
        kind: "tool_call_end",
        toolCallId: "stream_t1",
        status: "completed",
        latencyMs: 118,
        detail: "Context OK",
      },
    },
    {
      delayMs: 40,
      event: {
        kind: "text_message_start",
        messageId: params.assistantMessageId,
        role: "assistant",
      },
    },
  ];

  const deltas = chunkText(ASSISTANT_REPLY, 22);
  let d = 30;
  for (const delta of deltas) {
    steps.push({
      delayMs: d,
      event: {
        kind: "text_message_content",
        messageId: params.assistantMessageId,
        delta,
      },
    });
    d = 28 + Math.floor(Math.random() * 18);
  }

  steps.push(
    {
      delayMs: 40,
      event: { kind: "text_message_end", messageId: params.assistantMessageId },
    },
    {
      delayMs: 30,
      event: {
        kind: "a2ui_document",
        mode: "append",
        blocks: [summaryBlock],
      },
    },
    {
      delayMs: 20,
      event: { kind: "run_finished", runId: params.runId },
    },
  );

  return steps;
}
