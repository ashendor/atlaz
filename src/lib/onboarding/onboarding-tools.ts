import type { ToolActivity } from "@/lib/ag-ui/workspace-types";
import type { OnboardingStageId } from "@/lib/onboarding/types";

export function toolsForOnboardingStage(
  stage: OnboardingStageId,
): { tools: Record<string, ToolActivity>; toolOrder: string[] } {
  const tGraph: ToolActivity = {
    id: "t_graph",
    name: "scf.graph.relationship_index",
    phase: stage >= 4 ? "completed" : "running",
    latencyMs: 412,
    detail:
      stage >= 4
        ? "Buyer–supplier–funder edges indexed for program eligibility."
        : "Queuing document nodes for relationship resolution.",
  };
  const tKyc: ToolActivity = {
    id: "t_kyc",
    name: "scf.kyc.verify_counterparty",
    phase: stage >= 3 ? "completed" : stage >= 2 ? "running" : "queued",
    latencyMs: 620,
    detail:
      "Sanctions + ownership graph · depth per entity track.",
  };
  const tRisk: ToolActivity = {
    id: "t_risk",
    name: "scf.risk.eligibility_shadow",
    phase: stage >= 6 ? "completed" : stage >= 5 ? "running" : "queued",
    latencyMs: 540,
    detail: "Jurisdiction, concentration, and transaction readiness signals.",
  };

  const list = [tGraph, tKyc, tRisk];
  const tools: Record<string, ToolActivity> = {};
  const toolOrder: string[] = [];
  for (const t of list) {
    tools[t.id] = t;
    toolOrder.push(t.id);
  }
  return { tools, toolOrder };
}
