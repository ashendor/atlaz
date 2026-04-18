"use client";

import { motion } from "framer-motion";
import {
  guidedStepTitle,
  nextGuidedStepTitle,
} from "@/lib/onboarding/onboarding-action-surface";
import type { OnboardingStageId } from "@/lib/onboarding/types";

const TOTAL = 8;

/** Single-line guided stepper: current step + optional next (reduces visual noise vs full pipeline). */
export function OnboardingStageStrip({ stage }: { stage: OnboardingStageId }) {
  const label = guidedStepTitle[stage];
  const next = nextGuidedStepTitle(stage);

  return (
    <div className="relative shrink-0 border-b border-border/70 bg-muted/25 px-4 py-2.5 md:px-5">
      <div className="hairline-top absolute top-0 right-4 left-4 opacity-35" />
      <motion.p
        initial={{ opacity: 0.85 }}
        animate={{ opacity: 1 }}
        className="text-sm font-medium tracking-[-0.02em] text-foreground"
      >
        <span className="text-muted-foreground">Step {stage} of {TOTAL}</span>
        <span className="mx-1.5 text-muted-foreground/60">—</span>
        {label}
      </motion.p>
      {next ? (
        <p className="mt-1 text-xs text-muted-foreground/90">
          Next: {next}
        </p>
      ) : (
        <p className="mt-1 text-xs text-muted-foreground/80">
          Final step
        </p>
      )}
    </div>
  );
}
