import type { AgentWorkspaceState } from "@/lib/ag-ui/types";
import { buildOnboardingA2UI } from "@/lib/onboarding/build-a2ui";
import { toolsForOnboardingStage } from "@/lib/onboarding/onboarding-tools";
import type { ConversationMessage } from "@/lib/ag-ui/workspace-types";

const FRICTION_SEED = {
  missingDocument: true,
  riskFlag: true,
  incompleteRelationship: true,
} as const;

/** Fixed timestamps for SSR-safe hydration */
const onboardingSeedMessages: ConversationMessage[] = [
  {
    id: "onb_sys_1",
    role: "assistant",
    content:
      "Hi — I’ll guide you through setup one step at a time. First, tell us if you’re joining as a buyer, supplier, or funder. When you’re ready, choose an option on the right.",
    createdAt: "2026-04-16T16:00:00.000Z",
  },
];

export function createOnboardingAgentWorkspace(): AgentWorkspaceState {
  const { tools, toolOrder } = toolsForOnboardingStage(1);
  return {
    runId: null,
    isStreaming: false,
    messages: [...onboardingSeedMessages],
    tools,
    toolOrder,
    a2uiBlocks: buildOnboardingA2UI({
      stage: 1,
      entity: null,
      friction: FRICTION_SEED,
      selectedProductId: null,
    }),
    a2uiRailVisible: true,
    agentPhase: "idle",
    activitySummary: "Choose your role on the right to continue.",
  };
}

export const defaultOnboardingFriction = { ...FRICTION_SEED };
