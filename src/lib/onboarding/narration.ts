import type { TimedAgentEvent } from "@/lib/ag-ui/types";
import type { ConversationMessage } from "@/lib/ag-ui/workspace-types";
import { entityDisplayName, entityShortLabel } from "@/lib/onboarding/entity-meta";
import type { EntityType } from "@/lib/onboarding/types";

function chunkText(s: string, max = 24): string[] {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i += max) {
    parts.push(s.slice(i, i + max));
  }
  return parts.length ? parts : [s];
}

function streamAssistant(
  messageId: string,
  text: string,
  baseDelay: number,
  runId: string,
): TimedAgentEvent[] {
  const steps: TimedAgentEvent[] = [
    {
      delayMs: baseDelay,
      event: { kind: "text_message_start", messageId, role: "assistant" },
    },
  ];
  let d = 25;
  for (const delta of chunkText(text, 28)) {
    steps.push({
      delayMs: d,
      event: { kind: "text_message_content", messageId, delta },
    });
    d = 18;
  }
  steps.push({
    delayMs: 40,
    event: { kind: "text_message_end", messageId },
  });
  steps.push({
    delayMs: 30,
    event: { kind: "run_finished", runId },
  });
  return steps;
}

export function narrationAfterEntitySelect(
  entity: EntityType,
  runId: string,
): TimedAgentEvent[] {
  const userMsg: ConversationMessage = {
    id: `u_${runId}`,
    role: "user",
    content: `We're registering as ${entityShortLabel[entity]} — ${entityDisplayName[entity]}.`,
    createdAt: new Date().toISOString(),
  };
  const asstId = `asst_${runId}`;
  const reply = `Locked in as ${entityShortLabel[entity]}. Registry filings are on the right — confirm fields, then we open the KYC package with the correct program policy pack.`;

  return [
    { delayMs: 0, event: { kind: "run_started", runId } },
    { delayMs: 20, event: { kind: "user_message", message: userMsg } },
    { delayMs: 40, event: { kind: "agent_phase", phase: "thinking" } },
    ...streamAssistant(asstId, reply, 120, runId),
  ];
}

export function narrationStageAdvance(
  runId: string,
  assistantMessageId: string,
  userLine: string,
  assistantLine: string,
): TimedAgentEvent[] {
  const userMsg: ConversationMessage = {
    id: `u_${runId}`,
    role: "user",
    content: userLine,
    createdAt: new Date().toISOString(),
  };
  return [
    { delayMs: 0, event: { kind: "run_started", runId } },
    { delayMs: 15, event: { kind: "user_message", message: userMsg } },
    { delayMs: 35, event: { kind: "agent_phase", phase: "thinking" } },
    ...streamAssistant(assistantMessageId, assistantLine, 90, runId),
  ];
}

export function narrationApproval(
  runId: string,
  decision: "approve" | "reject" | "request_changes",
): TimedAgentEvent[] {
  const lines: Record<typeof decision, { user: string; assistant: string }> = {
    approve: {
      user: "Approve onboarding and activate for the program.",
      assistant:
        "Decision recorded — activation complete. Program rails and monitoring are live. Next: fund payables or extend DPO under facility terms.",
    },
    request_changes: {
      user: "Request changes on this approval packet.",
      assistant:
        "Change request queued to the applicant — KYC gaps and relationship attestations are assigned with owners.",
    },
    reject: {
      user: "Reject this onboarding application.",
      assistant:
        "Rejection logged with audit trail. The applicant can resubmit after remediation; vault access is frozen pending policy review.",
    },
  };
  return narrationStageAdvance(
    runId,
    `asst_${runId}`,
    lines[decision].user,
    lines[decision].assistant,
  );
}
