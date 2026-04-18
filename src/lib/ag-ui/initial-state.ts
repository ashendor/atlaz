import type { AgentWorkspaceState } from "@/lib/ag-ui/types";
import {
  demoA2UICatalog,
  demoInitialMessages,
  demoToolActivities,
} from "@/lib/demo/workspace-demo-catalog";

function toolsRecordFromSeed() {
  const tools: AgentWorkspaceState["tools"] = {};
  const toolOrder: string[] = [];
  for (const t of demoToolActivities) {
    tools[t.id] = t;
    toolOrder.push(t.id);
  }
  return { tools, toolOrder };
}

/** Empty AG-UI state for real supplier onboarding (no mock samples). */
export function createSupplierAgentWorkspace(): AgentWorkspaceState {
  return {
    runId: null,
    isStreaming: false,
    messages: [],
    tools: {},
    toolOrder: [],
    a2uiBlocks: [],
    a2uiRailVisible: false,
    agentPhase: "idle",
    activitySummary: null,
  };
}

/** Playground default: seeded demo transcript + tools + reference A2UI (not used in supplier flows). */
export function createInitialAgentWorkspace(): AgentWorkspaceState {
  const { tools, toolOrder } = toolsRecordFromSeed();
  return {
    runId: null,
    isStreaming: false,
    messages: [...demoInitialMessages],
    tools,
    toolOrder,
    a2uiBlocks: [],
    a2uiRailVisible: false,
    agentPhase: "tool_running",
    activitySummary:
      "Preview mode — use phase tabs or send a message to open the program rail.",
  };
}
