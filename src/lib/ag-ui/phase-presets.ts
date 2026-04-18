import type { A2UIBlock } from "@/lib/a2ui/schema";
import type { AgentPhase } from "@/lib/ag-ui/workspace-types";
import type { ToolActivity } from "@/lib/ag-ui/workspace-types";
import {
  demoA2UICatalog,
  demoToolActivities,
} from "@/lib/demo/workspace-demo-catalog";

export type PhasePresetId = AgentPhase | "demo_form" | "demo_approval";

function toRecord(order: ToolActivity[]) {
  const tools: Record<string, ToolActivity> = {};
  const toolOrder: string[] = [];
  for (const t of order) {
    tools[t.id] = t;
    toolOrder.push(t.id);
  }
  return { tools, toolOrder };
}

function deriveTools(
  phase: PhasePresetId,
): ToolActivity[] {
  const base: ToolActivity[] = demoToolActivities.map((t) => ({ ...t }));
  if (phase === "idle") {
    return base.map((t) => ({ ...t, phase: "queued" as const }));
  }
  if (phase === "thinking") {
    return base.map((t, i) =>
      i === 0
        ? { ...t, phase: "running", detail: "Reasoning over program rules, facility covenants, buyer concentration…" }
        : { ...t, phase: "queued" },
    );
  }
  if (phase === "tool_running") {
    return base;
  }
  if (phase === "tool_completed") {
    return base.map((t) => ({
      ...t,
      phase: "completed" as const,
      latencyMs: t.latencyMs ?? 640,
    }));
  }
  if (phase === "demo_form" || phase === "demo_approval") {
    return base.map((t) => ({
      ...t,
      phase: "completed" as const,
      latencyMs: 512,
    }));
  }
  return base.map((t) => ({ ...t, phase: "queued" as const }));
}

function a2uiForPhase(phase: PhasePresetId): A2UIBlock[] {
  if (phase === "demo_form") {
    return demoA2UICatalog.filter((b) => b.kind === "form");
  }
  if (phase === "demo_approval") {
    return demoA2UICatalog.filter((b) => b.kind === "approval");
  }
  return [...demoA2UICatalog];
}

/** Maps UI preset tabs to the pill phase (demo modes collapse to idle). */
export function displayPhaseForPreset(phase: PhasePresetId): AgentPhase {
  if (phase === "demo_form" || phase === "demo_approval") return "idle";
  return phase;
}

/**
 * Materialises the mock “phase preview” strip into concrete tool + A2UI data.
 * Wired via `activity_snapshot` + `agent_phase` + `a2ui_document` events.
 */
export function buildPhasePresetSnapshot(phase: PhasePresetId) {
  const tools = deriveTools(phase);
  const { tools: toolMap, toolOrder } = toRecord(tools);
  return {
    tools: toolMap,
    toolOrder,
    agentPhase: displayPhaseForPreset(phase),
    a2uiBlocks: a2uiForPhase(phase),
  };
}
