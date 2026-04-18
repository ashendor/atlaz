/**
 * Agent runner — single entry for the workspace intelligence layer.
 * - Loads structured snapshot (never trusts client journey state).
 * - Invokes the Workspace Agent (which may hand off to Onboarding / Programme agents).
 * - Normalizes output to `AgentTurnResponse` for the UI.
 *
 * Observability (server-only):
 * - Langfuse: trace `api_agent_run` is created in /api/agent/run; this file adds `workspace_agent_run`,
 *   tool_execution, specialist spans, and explicit deterministic_fallback events.
 * - Sentry: exceptions and structured-output failures are captured; deterministic fallback is not an exception.
 */

import { Runner, user } from "@openai/agents";
import { OpenAIProvider } from "@openai/agents-openai";
import type { LangfuseSpanClient, LangfuseTraceClient } from "langfuse";
import { workspaceAgent } from "@/lib/agents/workspace-agent";
import {
  buildWorkspaceAgentSnapshot,
  createWorkspaceAgentRunContext,
} from "@/lib/agents/context/build-workspace-context";
import type { AgentId, AgentTurnResponse } from "@/lib/agents/types";
import { agentTurnOutputSchema, type AgentTurnOutputParsed } from "@/lib/agents/agent-output-schema";
import { buildDeterministicAgentTurn } from "@/lib/agents/serializers/deterministic-turn";
import { parseA2UIPayload } from "@/lib/a2ui/schema";
import { getOpenAIClientConfig } from "@/lib/integrations/openai-client";
import { agentCommentary, primaryCenterLine } from "@/lib/agents/commentary";
import {
  finalizeWorkspaceAgentSpan,
  recordDeterministicFallback,
  recordNormalizedTurn,
  recordRunItemsOnTrace,
  recordWorkspaceAgentRunSpan,
} from "@/lib/observability/agent-run-langfuse";
import { captureAgentException, captureAgentMessage } from "@/lib/observability/sentry";

export type AgentRunEvent = {
  clientEvent?: "bootstrap" | "session_ready" | "after_action" | "user_message";
  /** A2UI action or other client payload — JSON-serializable only. */
  action?: unknown;
  /** Free-text from the workspace chat input — passed to the agent as context only. */
  userMessage?: string;
};

function specialistToAgentId(
  specialist: "workspace" | "onboarding" | "programme",
): AgentId {
  return specialist;
}

function normalizeTurn(
  parsed: AgentTurnOutputParsed,
  specialist: "workspace" | "onboarding" | "programme",
): AgentTurnResponse {
  const a2ui = parsed.a2ui ? parseA2UIPayload(parsed.a2ui) : undefined;
  const defaultAgent = specialistToAgentId(specialist);
  const commentary = parsed.commentary.map((c) =>
    agentCommentary({
      type: c.type,
      content: c.content,
      agent: c.agent ?? defaultAgent,
      delivery: "agent",
      metadata: c.metadata,
    }),
  );
  const centerMessage =
    parsed.centerMessage?.trim() || primaryCenterLine(commentary);
  return {
    source: "llm",
    workspaceMode: parsed.workspaceMode,
    commentary,
    centerMessage,
    centerContextSummary: parsed.centerContextSummary,
    a2ui,
    topBar: parsed.topBar,
    roleContextHint: parsed.roleContextHint,
    nextAction: parsed.nextAction,
    meta: {
      specialist,
      streamReady: true,
      rightPanelAttention: Boolean(a2ui && a2ui.length > 0),
    },
  };
}

function specialistFromLastAgent(name: string | undefined): "workspace" | "onboarding" | "programme" {
  if (name === "Onboarding") return "onboarding";
  if (name === "Programme") return "programme";
  return "workspace";
}

function finalizeTurnObservability(
  trace: LangfuseTraceClient | null | undefined,
  turn: AgentTurnResponse,
): void {
  recordNormalizedTurn(trace ?? null, {
    source: turn.source,
    workspaceMode: turn.workspaceMode,
    specialist: turn.meta?.specialist,
    commentaryLines: turn.commentary.length,
  });
}

export async function runWorkspaceAgentTurn(input: {
  authUserId: string | null;
  email: string | null;
  event?: AgentRunEvent;
  /** Root Langfuse trace from POST /api/agent/run (optional). */
  langfuseTrace?: LangfuseTraceClient | null;
}): Promise<AgentTurnResponse> {
  const trace = input.langfuseTrace ?? null;

  const snapshot = await buildWorkspaceAgentSnapshot({
    authUserId: input.authUserId,
    email: input.email,
  });

  if (!snapshot.authenticated) {
    const turn = buildDeterministicAgentTurn({
      snapshot,
      userMessage:
        typeof input.event?.userMessage === "string"
          ? input.event.userMessage
          : undefined,
    });
    /** Expected guest surface — not an error fallback (see deterministic_fallback for real failures). */
    if (trace) {
      trace.event({
        name: "guest_session_turn",
        metadata: { source: "unauthenticated", workspaceMode: turn.workspaceMode },
      });
    }
    finalizeTurnObservability(trace, turn);
    return turn;
  }

  const skipLlm =
    process.env.ATLaz_AGENT_DISABLE_LLM === "1" ||
    process.env.ATLaz_AGENT_DISABLE_LLM === "true";

  if (skipLlm) {
    const turn = buildDeterministicAgentTurn({
      snapshot,
      fallbackReason: "llm_disabled_by_env",
    });
    recordDeterministicFallback(trace, {
      reason: "llm_disabled_by_env",
      source: "deterministic",
      workspaceMode: turn.workspaceMode,
    });
    finalizeTurnObservability(trace, turn);
    return turn;
  }

  const runContext = await createWorkspaceAgentRunContext(
    input.authUserId!,
    input.email,
  );

  const payload = {
    clientEvent: input.event?.clientEvent ?? "bootstrap",
    action: input.event?.action ?? null,
    userMessage:
      typeof input.event?.userMessage === "string"
        ? input.event.userMessage.trim() || null
        : null,
    snapshot: runContext.snapshot,
  };

  const body = [
    "Workspace event:",
    JSON.stringify(payload, null, 2),
    "",
    payload.userMessage
      ? `User message (chat):\n${payload.userMessage}\n`
      : "",
    "Decide the next user-facing state. Use handoff tools when appropriate. Specialists must return structured JSON matching the output schema (including the commentary array).",
  ].join("\n");

  let workspaceSpan: LangfuseSpanClient | null = null;
  if (trace) {
    workspaceSpan = recordWorkspaceAgentRunSpan(trace, {
      promptPreview: body,
      suggestedWorkspaceMode: runContext.snapshot.suggestedWorkspaceMode,
    });
  }

  try {
    const { apiKey, baseURL } = getOpenAIClientConfig();
    const runner = new Runner({
      modelProvider: new OpenAIProvider({ apiKey, baseURL }),
      tracingDisabled: true,
      traceIncludeSensitiveData: false,
    });
    const result = await runner.run(workspaceAgent, [user(body)], {
      context: runContext,
      maxTurns: 30,
    });

    if (workspaceSpan) {
      recordRunItemsOnTrace(workspaceSpan, result.newItems);
    }

    const raw = result.finalOutput;
    const parsed = agentTurnOutputSchema.safeParse(raw);
    if (!parsed.success) {
      captureAgentMessage("agent_structured_output_invalid", "warning", {
        issues: parsed.error.flatten(),
        lastAgent: result.lastAgent?.name,
      });
      recordDeterministicFallback(trace, {
        reason: "structured_output_invalid",
        source: "deterministic",
      });
      if (workspaceSpan) {
        workspaceSpan.end({
          metadata: {
            structuredOutputInvalid: true,
            parseIssues: parsed.error.flatten(),
          },
        });
      }
      const turn = buildDeterministicAgentTurn({
        snapshot: runContext.snapshot,
        fallbackReason: "structured_output_invalid",
      });
      finalizeTurnObservability(trace, turn);
      return turn;
    }

    if (workspaceSpan) {
      finalizeWorkspaceAgentSpan(workspaceSpan, result, parsed.data);
    }

    const spec = specialistFromLastAgent(result.lastAgent?.name);
    const turn = normalizeTurn(parsed.data, spec);
    finalizeTurnObservability(trace, turn);
    return turn;
  } catch (e) {
    captureAgentException(e, {
      stage: "workspace_agent_run",
      authUserId: input.authUserId ?? undefined,
    });
    recordDeterministicFallback(trace, {
      reason: "agent_run_failed",
      source: "deterministic",
    });
    if (workspaceSpan) {
      workspaceSpan.end({
        metadata: {
          error: e instanceof Error ? e.message : String(e),
        },
      });
    }
    const turn = buildDeterministicAgentTurn({
      snapshot,
      fallbackReason: "agent_run_failed",
    });
    finalizeTurnObservability(trace, turn);
    return turn;
  }
}
