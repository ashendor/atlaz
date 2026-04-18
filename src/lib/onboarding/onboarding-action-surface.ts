import type { A2UIBlock } from "@/lib/a2ui/schema";
import type { AgentPhase } from "@/lib/ag-ui/workspace-types";
import type { OnboardingStageId } from "@/lib/onboarding/types";

/** Short titles for the guided stepper (non-technical). */
export const guidedStepTitle: Record<OnboardingStageId, string> = {
  1: "Your role",
  2: "Company details",
  3: "Documents",
  4: "Trading partners",
  5: "Risk & eligibility",
  6: "Program choice",
  7: "Approval",
  8: "Activation",
};

export const GUIDED_STEP_TOTAL = 8 as const;

export function nextGuidedStepTitle(stage: OnboardingStageId): string | null {
  if (stage >= 8) return null;
  return guidedStepTitle[(stage + 1) as OnboardingStageId];
}

/**
 * True when the right rail should expand and ask for user input
 * (not passive info-only blocks).
 */
export function onboardingNeedsUserAction(blocks: A2UIBlock[]): boolean {
  if (!blocks.length) return false;
  return blocks.some((b) => {
    switch (b.kind) {
      case "entity_selector":
      case "form":
      case "document_collection":
      case "relationship_graph":
      case "product_cards":
      case "approval":
      case "risk_eligibility":
        return true;
      default:
        return false;
    }
  });
}

/** Friendly status line for the activity strip (no tool names). */
export function guidedActivityLine(
  phase: AgentPhase,
  activitySummary: string | null | undefined,
): string {
  if (phase === "thinking" || phase === "tool_running") {
    return "Checking your details…";
  }
  if (phase === "tool_completed") {
    return "Done — continuing.";
  }
  if (activitySummary && !looksTechnical(activitySummary)) {
    return simplifySummary(activitySummary);
  }
  if (activitySummary && looksTechnical(activitySummary)) {
    return "Working on your application…";
  }
  return "Ready when you are.";
}

function looksTechnical(s: string): boolean {
  return (
    /scf\.|kyc\.|correlation|ses_|tool_call|AG-UI|a2ui_|run_|tl_/i.test(s) ||
    s.includes("—") && s.length > 80
  );
}

function simplifySummary(s: string): string {
  return s
    .replace(/Standby ·/i, "")
    .replace(/select counterparty role/i, "Choose your role on the right.")
    .replace(/^Ingested ·/i, "Received: ")
    .trim()
    .slice(0, 120);
}

/**
 * Supplier onboarding: activity line is driven only by `activitySummary` from the API
 * (last agent event / GET summary) plus phase for busy shimmer — no generic guided overrides.
 */
export function supplierActivityLine(
  phase: AgentPhase,
  activitySummary: string | null | undefined,
): string {
  const busy = phase === "thinking" || phase === "tool_running";
  if (activitySummary?.trim()) {
    return activitySummary.trim();
  }
  if (busy) {
    return "Saving…";
  }
  return "Ready when you are.";
}
