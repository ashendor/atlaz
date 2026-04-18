import type { TimedAgentEvent } from "@/lib/ag-ui/types";
import type { ConversationMessage } from "@/lib/ag-ui/workspace-types";
import type { OnboardingLifecycleEvent } from "@/lib/onboarding/ag-ui/lifecycle-events";
import { entityDisplayName } from "@/lib/onboarding/entity-meta";

function chunkText(s: string, max = 26): string[] {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i += max) {
    parts.push(s.slice(i, i + max));
  }
  return parts.length ? parts : [s];
}

function sysMsg(id: string, content: string): ConversationMessage {
  return {
    id,
    role: "system",
    content,
    createdAt: new Date().toISOString(),
  };
}

function streamAssistant(
  runId: string,
  messageId: string,
  text: string,
  startDelay: number,
): TimedAgentEvent[] {
  const steps: TimedAgentEvent[] = [
    {
      delayMs: startDelay,
      event: { kind: "text_message_start", messageId, role: "assistant" },
    },
  ];
  let d = 20;
  for (const delta of chunkText(text, 28)) {
    steps.push({
      delayMs: d,
      event: { kind: "text_message_content", messageId, delta },
    });
    d = 16;
  }
  steps.push({
    delayMs: 35,
    event: { kind: "text_message_end", messageId },
  });
  steps.push({
    delayMs: 25,
    event: { kind: "run_finished", runId },
  });
  return steps;
}

/** Prepends run_started so assistant streaming follows a completed prior run. */
function withAssistantRun(
  runId: string,
  steps: TimedAgentEvent[],
): TimedAgentEvent[] {
  return [{ delayMs: 0, event: { kind: "run_started", runId } }, ...steps];
}

/**
 * Pure: maps a single lifecycle event into timed AG-UI-style domain events.
 * Replace this module with a server-driven parser when wiring real AG-UI.
 */
export function expandOnboardingLifecycleEvent(
  event: OnboardingLifecycleEvent,
): TimedAgentEvent[] {
  const runId = `run_${event.correlationId}`;

  switch (event.kind) {
    case "onboarding_started": {
      const toolOpen = `tl_${event.correlationId}_open`;
      return [
        {
          delayMs: 0,
          event: { kind: "run_started", runId },
        },
        {
          delayMs: 15,
          event: {
            kind: "activity_summary",
            summary: "Getting your workspace ready…",
          },
        },
        {
          delayMs: 25,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_1`,
              "Session started — follow the guide on the left.",
            ),
          },
        },
        {
          delayMs: 40,
          event: {
            kind: "tool_call_start",
            toolCallId: toolOpen,
            toolName: "scf.onboarding.open_session",
            detail: "Preparing your onboarding workspace…",
          },
        },
        {
          delayMs: 90,
          event: {
            kind: "tool_call_end",
            toolCallId: toolOpen,
            status: "completed",
            latencyMs: 84,
            detail: "You can choose your role on the right.",
          },
        },
        {
          delayMs: 30,
          event: { kind: "agent_phase", phase: "idle" },
        },
        {
          delayMs: 20,
          event: {
            kind: "activity_summary",
            summary: "Choose your role on the right.",
          },
        },
        { delayMs: 15, event: { kind: "run_finished", runId } },
      ];
    }

    case "entity_type_selected": {
      const name = entityDisplayName[event.entity];
      const tool = `tl_${event.correlationId}_kyc`;
      const msgId = `asst_${event.correlationId}_ent`;
      const line = `You chose ${event.entity === "buyer" ? "Buyer" : event.entity === "supplier" ? "Supplier" : "Funder"} (${name}). Next, check your company details on the right and confirm they look correct.`;
      return [
        { delayMs: 0, event: { kind: "run_started", runId } },
        {
          delayMs: 10,
          event: {
            kind: "activity_summary",
            summary: "Checking public records for your company…",
          },
        },
        {
          delayMs: 20,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_e`,
              `${event.entity === "buyer" ? "Buyer" : event.entity === "supplier" ? "Supplier" : "Funder"} selected — ${name}`,
            ),
          },
        },
        {
          delayMs: 25,
          event: {
            kind: "tool_call_start",
            toolCallId: tool,
            toolName: "scf.kyc.verify_counterparty",
            detail: "Verifying company information…",
          },
        },
        {
          delayMs: 140,
          event: {
            kind: "tool_call_end",
            toolCallId: tool,
            status: "completed",
            latencyMs: 228,
            detail: "Basics look good — please confirm on the form.",
          },
        },
        ...streamAssistant(runId, msgId, line, 40),
        {
          delayMs: 0,
          event: {
            kind: "activity_summary",
            summary: "Confirm your company details on the right.",
          },
        },
      ];
    }

    case "form_requested": {
      return [
        {
          delayMs: 0,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_fq`,
              "Your company form is ready on the right.",
            ),
          },
        },
        {
          delayMs: 15,
          event: {
            kind: "activity_summary",
            summary: "Fill in or confirm your company profile.",
          },
        },
      ];
    }

    case "form_submitted": {
      const tool = `tl_${event.correlationId}_seal`;
      const msgId = `asst_${event.correlationId}_fs`;
      const assistantLine =
        "Thanks — we saved your profile. Next, upload the documents listed on the right. We’ll check each file for you.";
      return [
        { delayMs: 0, event: { kind: "run_started", runId } },
        {
          delayMs: 12,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_fs`,
              "Profile saved — document step is next.",
            ),
          },
        },
        {
          delayMs: 20,
          event: {
            kind: "activity_summary",
            summary: "Saving your profile…",
          },
        },
        {
          delayMs: 25,
          event: {
            kind: "tool_call_start",
            toolCallId: tool,
            toolName: "scf.profile.commit_and_route",
            detail: "Preparing your document checklist…",
          },
        },
        {
          delayMs: 110,
          event: {
            kind: "tool_call_end",
            toolCallId: tool,
            status: "completed",
            latencyMs: 102,
            detail: "Checklist ready — see the right panel.",
          },
        },
        {
          delayMs: 20,
          event: { kind: "agent_phase", phase: "tool_completed" },
        },
        {
          delayMs: 18,
          event: {
            kind: "activity_summary",
            summary: "Opening the document step…",
          },
        },
        ...streamAssistant(runId, msgId, assistantLine, 30),
        {
          delayMs: 0,
          event: {
            kind: "activity_summary",
            summary: "Upload and verify your documents on the right.",
          },
        },
      ];
    }

    case "document_uploaded": {
      return [
        {
          delayMs: 0,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_du`,
              `Received: ${event.label}`,
            ),
          },
        },
        {
          delayMs: 12,
          event: {
            kind: "activity_summary",
            summary: `Received: ${event.label}`,
          },
        },
      ];
    }

    case "document_verification_started": {
      const tool = `tl_${event.correlationId}_dv`;
      return [
        { delayMs: 0, event: { kind: "run_started", runId } },
        {
          delayMs: 10,
          event: {
            kind: "activity_summary",
            summary: "Verifying documents…",
          },
        },
        {
          delayMs: 15,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_dvs`,
              "Checking your document…",
            ),
          },
        },
        {
          delayMs: 25,
          event: {
            kind: "tool_call_start",
            toolCallId: tool,
            toolName: "vault.policy.scan",
            detail: "Scanning file…",
          },
        },
        {
          delayMs: 0,
          event: { kind: "agent_phase", phase: "tool_running" },
        },
      ];
    }

    case "document_verified": {
      const tool = `tl_${event.correlationId}_dv`;
      return [
        {
          delayMs: 80,
          event: {
            kind: "tool_call_end",
            toolCallId: tool,
            status: "completed",
            latencyMs: 420,
            detail: "Document looks good.",
          },
        },
        {
          delayMs: 20,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_dv_ok`,
              "Document verified.",
            ),
          },
        },
        {
          delayMs: 15,
          event: {
            kind: "activity_summary",
            summary: "Document verified — you can continue.",
          },
        },
        {
          delayMs: 15,
          event: { kind: "agent_phase", phase: "idle" },
        },
        { delayMs: 15, event: { kind: "run_finished", runId } },
      ];
    }

    case "document_rejected": {
      const tool = `tl_${event.correlationId}_dv`;
      return [
        {
          delayMs: 60,
          event: {
            kind: "tool_call_end",
            toolCallId: tool,
            status: "failed",
            detail: event.reason,
          },
        },
        {
          delayMs: 20,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_rej`,
              `We couldn’t accept this file: ${event.reason}`,
            ),
          },
        },
        {
          delayMs: 15,
          event: {
            kind: "activity_summary",
            summary: "Please fix the issue and try again.",
          },
        },
        { delayMs: 15, event: { kind: "agent_phase", phase: "idle" } },
        { delayMs: 15, event: { kind: "run_finished", runId } },
      ];
    }

    case "relationship_linked": {
      const tool = `tl_${event.correlationId}_rel`;
      return [
        { delayMs: 0, event: { kind: "run_started", runId } },
        {
          delayMs: 12,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_rl`,
              "Saving how your company connects to partners…",
            ),
          },
        },
        {
          delayMs: 20,
          event: {
            kind: "tool_call_start",
            toolCallId: tool,
            toolName: "scf.graph.relationship_attest",
            detail: "Linking trading partners…",
          },
        },
        {
          delayMs: 95,
          event: {
            kind: "tool_call_end",
            toolCallId: tool,
            status: "completed",
            latencyMs: 88,
            detail: "Partner links saved.",
          },
        },
        {
          delayMs: 20,
          event: {
            kind: "activity_summary",
            summary: "Partners saved — next we’ll review risk.",
          },
        },
        { delayMs: 15, event: { kind: "run_finished", runId } },
      ];
    }

    case "risk_analysis_started": {
      const tool = `tl_${event.correlationId}_risk`;
      return [
        { delayMs: 0, event: { kind: "run_started", runId } },
        {
          delayMs: 10,
          event: {
            kind: "activity_summary",
            summary: "Running risk synthesis…",
          },
        },
        {
          delayMs: 15,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_ra`,
              "Reviewing risk and eligibility…",
            ),
          },
        },
        {
          delayMs: 25,
          event: {
            kind: "tool_call_start",
            toolCallId: tool,
            toolName: "scf.risk.eligibility_shadow",
            detail: "Running risk checks…",
          },
        },
        { delayMs: 0, event: { kind: "agent_phase", phase: "thinking" } },
      ];
    }

    case "risk_flag_detected": {
      return [
        {
          delayMs: 30,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_rf`,
              `We need a closer look: ${event.detail}`,
            ),
          },
        },
        {
          delayMs: 15,
          event: {
            kind: "activity_summary",
            summary: "Extra review may be needed — see details in the next step.",
          },
        },
      ];
    }

    case "eligibility_computed": {
      const tool = `tl_${event.correlationId}_risk`;
      return [
        {
          delayMs: 70,
          event: {
            kind: "tool_call_end",
            toolCallId: tool,
            status: "completed",
            latencyMs: 512,
            detail:
              event.status === "eligible"
                ? "You’re eligible to continue."
                : event.status === "conditional"
                  ? "You can continue with a few conditions."
                  : "See the summary for next steps.",
          },
        },
        {
          delayMs: 20,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_el`,
              `Eligibility: ${event.status}`,
            ),
          },
        },
        {
          delayMs: 15,
          event: {
            kind: "activity_summary",
            summary:
              event.status === "eligible"
                ? "Eligibility looks good."
                : event.status === "conditional"
                  ? "Eligibility is conditional — we’ll spell out what that means."
                  : "Check the summary for eligibility.",
          },
        },
        {
          delayMs: 15,
          event: { kind: "agent_phase", phase: "idle" },
        },
        { delayMs: 15, event: { kind: "run_finished", runId } },
      ];
    }

    case "approval_requested": {
      return [
        {
          delayMs: 0,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_ar`,
              "Your application is ready for a decision.",
            ),
          },
        },
        {
          delayMs: 12,
          event: {
            kind: "activity_summary",
            summary: "Waiting on approval.",
          },
        },
      ];
    }

    case "approval_completed": {
      return [
        {
          delayMs: 0,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_ac`,
              event.decision === "approved"
                ? "Approved — you’re almost done."
                : `Decision: ${event.decision}`,
            ),
          },
        },
        {
          delayMs: 12,
          event: {
            kind: "activity_summary",
            summary:
              event.decision === "approved"
                ? "Approved · proceeding to activation"
                : `Decision recorded · ${event.decision}`,
          },
        },
      ];
    }

    case "onboarding_completed": {
      const msgId = `asst_${event.correlationId}_done`;
      const line = `All set — ${event.entityLabel} is active. You can start using the program from your dashboard.`;
      return [
        { delayMs: 0, event: { kind: "run_started", runId } },
        {
          delayMs: 10,
          event: {
            kind: "system_message",
            message: sysMsg(
              `sys_${event.correlationId}_oc`,
              "Onboarding complete.",
            ),
          },
        },
        {
          delayMs: 20,
          event: {
            kind: "activity_summary",
            summary: "Activation complete.",
          },
        },
        ...streamAssistant(runId, msgId, line, 80),
        {
          delayMs: 0,
          event: {
            kind: "activity_summary",
            summary: "You’re ready to go.",
          },
        },
      ];
    }

    default: {
      const _e: never = event;
      return _e;
    }
  }
}

/** Merge multiple lifecycle expansions into one playback queue (sequential). */
export function concatTimed(
  blocks: TimedAgentEvent[][],
): TimedAgentEvent[] {
  const out: TimedAgentEvent[] = [];
  for (const b of blocks) {
    out.push(...b);
  }
  return out;
}

export function buildDocumentVerificationChain(
  correlationId: string,
  opts: { missingDocument: boolean },
): TimedAgentEvent[] {
  const base = concatTimed([
    expandOnboardingLifecycleEvent({
      kind: "document_uploaded",
      documentId: "doc_batch_primary",
      label: "Document pack",
      correlationId,
    }),
    expandOnboardingLifecycleEvent({
      kind: "document_verification_started",
      documentId: "doc_batch_primary",
      correlationId,
    }),
  ]);

  const tail = opts.missingDocument
    ? expandOnboardingLifecycleEvent({
        kind: "document_rejected",
        documentId: "doc_exhibit_b",
        reason: "We need the signed exhibit before we can continue.",
        correlationId,
      })
    : expandOnboardingLifecycleEvent({
        kind: "document_verified",
        documentId: "doc_batch_primary",
        correlationId,
      });

  return [...base, ...tail];
}

/** Document gate + agent narration before relationship stage. */
export function buildDocumentToRelationshipSequence(
  correlationId: string,
  friction: { missingDocument: boolean },
): TimedAgentEvent[] {
  const runId = `run_${correlationId}`;
  const msgId = `asst_${correlationId}_doc`;
  const assistantLine =
    "We’re reviewing your files. Next, we’ll connect your trading partners so funding routes correctly.";
  return [
    ...buildDocumentVerificationChain(correlationId, friction),
    ...withAssistantRun(
      runId,
      streamAssistant(runId, msgId, assistantLine, 45),
    ),
    {
      delayMs: 0,
      event: {
        kind: "activity_summary",
        summary: "Next: link your partners on the right.",
      },
    },
  ];
}

export function buildRelationshipToRiskSequence(
  correlationId: string,
): TimedAgentEvent[] {
  const runId = `run_${correlationId}`;
  const msgId = `asst_${correlationId}_rel`;
  return [
    ...expandOnboardingLifecycleEvent({
      kind: "relationship_linked",
      fromId: "n_buy",
      toId: "n_fun",
      correlationId,
    }),
    ...withAssistantRun(
      runId,
      streamAssistant(
        runId,
        msgId,
        "Partner links are saved. Next we’ll run risk and eligibility — sit tight for a moment.",
        35,
      ),
    ),
    {
      delayMs: 0,
      event: {
        kind: "activity_summary",
        summary: "Reviewing risk and eligibility…",
      },
    },
  ];
}

export function buildRiskToProductSequence(
  correlationId: string,
  friction: { riskFlag: boolean },
): TimedAgentEvent[] {
  const rid = correlationId;
  const blocks: TimedAgentEvent[][] = [
    expandOnboardingLifecycleEvent({
      kind: "risk_analysis_started",
      correlationId: rid,
    }),
  ];
  if (friction.riskFlag) {
    blocks.push(
      expandOnboardingLifecycleEvent({
        kind: "risk_flag_detected",
        code: "JUR-112",
        detail: "Medium-risk jurisdiction on material entity — enhanced due diligence before eligibility.",
        correlationId: rid,
      }),
    );
  }
  blocks.push(
    expandOnboardingLifecycleEvent({
      kind: "eligibility_computed",
      status: friction.riskFlag ? "conditional" : "eligible",
      correlationId: rid,
    }),
  );
  const runId = `run_${rid}`;
  const msgId = `asst_${rid}_risk`;
  return [
    ...concatTimed(blocks),
    ...withAssistantRun(
      runId,
      streamAssistant(
        runId,
        msgId,
        "Risk came back with conditions — that’s normal. Pick the program on the right that fits how you want to fund.",
        40,
      ),
    ),
    {
      delayMs: 0,
      event: {
        kind: "activity_summary",
        summary: "Choose your program on the right.",
      },
    },
  ];
}

export function buildProductToApprovalSequence(
  correlationId: string,
): TimedAgentEvent[] {
  const runId = `run_${correlationId}`;
  const msgId = `asst_${correlationId}_prod`;
  return [
    ...expandOnboardingLifecycleEvent({
      kind: "approval_requested",
      correlationId,
    }),
    ...withAssistantRun(
      runId,
      streamAssistant(
        runId,
        msgId,
        "Your package is ready for review. Check the summary and submit a decision on the right when you’re ready.",
        35,
      ),
    ),
    {
      delayMs: 0,
      event: {
        kind: "activity_summary",
        summary: "Approval pending — complete the step on the right.",
      },
    },
  ];
}
