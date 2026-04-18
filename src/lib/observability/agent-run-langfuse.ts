/**
 * Maps OpenAI Agents SDK `RunResult.newItems` into Langfuse spans/events.
 * Logical names: workspace_agent_run, onboarding_agent_run, programme_agent_run, tool_execution.
 */

import type { RunItem } from "@openai/agents-core";
import type { LangfuseSpanClient, LangfuseTraceClient } from "langfuse";
import { truncateForObs } from "@/lib/observability/langfuse";

/** Trace or nested span — both support `.span()` / `.event()` for child observations. */
type LangfuseObservationParent = LangfuseTraceClient | LangfuseSpanClient;

function safeJson(value: unknown, max = 8000): string {
  try {
    const s = JSON.stringify(value);
    return truncateForObs(s, max);
  } catch {
    return "[unserializable]";
  }
}

export function recordWorkspaceAgentRunSpan(
  trace: LangfuseTraceClient,
  input: {
    promptPreview: string;
    suggestedWorkspaceMode: string;
  },
): LangfuseSpanClient {
  return trace.span({
    name: "workspace_agent_run",
    input: {
      suggestedWorkspaceMode: input.suggestedWorkspaceMode,
      promptPreview: truncateForObs(input.promptPreview, 4000),
    },
    metadata: {
      instruction: "WORKSPACE_AGENT_INSTRUCTIONS + A2UI_RULES + event payload",
    },
  });
}

function toolMetaFromCallItem(item: RunItem): { name: string; args?: string; agent?: string } {
  const anyItem = item as {
    agent?: { name?: string };
    rawItem?: { name?: string; arguments?: string; type?: string };
  };
  const raw = anyItem.rawItem;
  const name =
    raw && typeof raw === "object" && "name" in raw && raw.name
      ? String(raw.name)
      : raw?.type ?? "tool";
  return {
    name,
    args: raw?.arguments,
    agent: anyItem.agent?.name,
  };
}

/** Emit spans for handoffs, tools, and specialist activity from SDK run items (nested under `parent`). */
export function recordRunItemsOnTrace(
  parent: LangfuseObservationParent,
  items: RunItem[],
): void {
  let pendingTool: { name: string; agentName: string; args?: string } | null = null;

  for (const item of items) {
    switch (item.type) {
      case "handoff_call_item": {
        const anyItem = item as { agent?: { name?: string } };
        parent.event({
          name: "handoff_call",
          metadata: {
            fromAgent: anyItem.agent?.name,
          },
        });
        break;
      }
      case "handoff_output_item": {
        const h = item as {
          sourceAgent?: { name?: string };
          targetAgent?: { name?: string };
        };
        const target = h.targetAgent?.name ?? "unknown";
        const spanName = specialistSpanName(target);
        parent
          .span({
            name: spanName,
            metadata: {
              handoff: true,
              sourceAgent: h.sourceAgent?.name,
              targetAgent: target,
            },
          })
          .end();
        break;
      }
      case "tool_call_item": {
        const t = toolMetaFromCallItem(item);
        pendingTool = {
          name: t.name,
          agentName: t.agent ?? "?",
          args: t.args,
        };
        break;
      }
      case "tool_call_output_item": {
        const t = item as { output?: unknown; agent?: { name?: string } };
        const tool = pendingTool;
        pendingTool = null;
        const span = parent.span({
          name: "tool_execution",
          input: tool
            ? {
                tool: tool.name,
                agent: tool.agentName,
                arguments: tool.args ? truncateForObs(tool.args, 4000) : undefined,
              }
            : { note: "orphan_output" },
          metadata: { agent: t.agent?.name },
        });
        span.end({
          output: truncateForObs(safeJson(t.output), 12000),
        });
        break;
      }
      default:
        break;
    }
  }
}

function specialistSpanName(agentName: string): string {
  if (agentName === "Onboarding") return "onboarding_agent_run";
  if (agentName === "Programme") return "programme_agent_run";
  return `agent_${agentName.toLowerCase().replace(/\s+/g, "_")}`;
}

export function finalizeWorkspaceAgentSpan(
  span: LangfuseSpanClient,
  result: {
    lastAgent?: { name?: string };
    newItems: RunItem[];
    lastResponseId?: string;
  },
  finalOutputSummary: unknown,
): void {
  span.end({
    output: {
      lastAgent: result.lastAgent?.name,
      newItemsCount: result.newItems.length,
      finalOutput: truncateForObs(safeJson(finalOutputSummary), 12000),
    },
    metadata: {
      lastResponseId: result.lastResponseId,
    },
  });
}

export function recordDeterministicFallback(
  trace: LangfuseTraceClient | null,
  input: {
    reason: string;
    source: "unauthenticated" | "deterministic";
    workspaceMode?: string;
  },
): void {
  if (!trace) return;
  trace.event({
    name: "deterministic_fallback",
    metadata: {
      isFallback: true,
      notAgentSuccess: true,
      reason: input.reason,
      source: input.source,
      workspaceMode: input.workspaceMode,
    },
  });
}

export function recordNormalizedTurn(
  trace: LangfuseTraceClient | null,
  output: {
    source: string;
    workspaceMode: string;
    specialist?: string;
    commentaryLines: number;
  },
): void {
  if (!trace) return;
  trace.event({
    name: "normalized_agent_turn",
    metadata: {
      source: output.source,
      workspaceMode: output.workspaceMode,
      specialist: output.specialist,
      commentaryLines: output.commentaryLines,
    },
  });
}
