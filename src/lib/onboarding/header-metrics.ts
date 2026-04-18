import type { OnboardingFriction, OnboardingStageId } from "@/lib/onboarding/types";

export type HeaderRiskLevel = "low" | "moderate" | "elevated" | "high";

export function onboardingProgressPercent(stage: OnboardingStageId): number {
  return Math.min(100, Math.round(((stage - 1) / 7) * 100));
}

export function onboardingRiskLevel(
  stage: OnboardingStageId,
  friction: OnboardingFriction,
): HeaderRiskLevel {
  if (stage >= 8) return "low";
  if (friction.riskFlag && stage >= 3 && stage <= 6) return "high";
  if (friction.missingDocument || friction.incompleteRelationship) {
    if (stage >= 3 && stage <= 5) return "elevated";
  }
  if (stage <= 2) return "moderate";
  return "moderate";
}
