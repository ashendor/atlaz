"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { DynamicUIRenderer } from "@/components/a2ui/dynamic-ui-renderer";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { A2UIBlock } from "@/lib/a2ui/schema";
import type { A2UIUserAction } from "@/lib/onboarding/a2ui-actions";
import { guidedStepTitle } from "@/lib/onboarding/onboarding-action-surface";
import type { OnboardingStageId } from "@/lib/onboarding/types";

const ease = [0.16, 1, 0.3, 1] as const;

type Props = {
  liveBlocks: A2UIBlock[];
  onAction?: (action: A2UIUserAction) => void;
  /** When true, panel expands and highlights — user input expected on the right. */
  needsUserAction: boolean;
  stage: OnboardingStageId;
  /** Pass `supplier` for real supplier onboarding (editable A2UI). */
  a2uiSurface?: "onboarding" | "supplier";
  /** When set, overrides idle “Step N of M” for supplier slice. */
  supplierMeta?: { step: number; total: number; title: string };
};

/**
 * Guided onboarding rail: one focus at a time. Expands with emphasis when
 * `needsUserAction`; otherwise shows a calm summary strip.
 */
export function ScfOnboardingSurface({
  liveBlocks,
  onAction,
  needsUserAction,
  stage,
  a2uiSurface = "onboarding",
  supplierMeta,
}: Props) {
  const stepTitle = supplierMeta?.title ?? guidedStepTitle[stage];
  const stepTotal = supplierMeta?.total ?? 8;
  const stepNum = supplierMeta?.step ?? stage;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <AnimatePresence mode="wait">
        {needsUserAction ? (
          <motion.div
            key="active"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.4, ease }}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <div className="shrink-0 border-b border-primary/18 bg-muted/35 px-3 py-3 md:px-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/45 opacity-50" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary shadow-[0_0_12px_color-mix(in_oklab,var(--primary)_85%,transparent)]" />
                </span>
                <p className="text-sm font-semibold tracking-tight text-foreground/95">
                  Action required
                </p>
                <span className="type-secondary">
                  — Complete this step on the right
                </span>
              </div>
            </div>
            <ScrollArea className="min-h-0 flex-1">
              <div className="p-3 pb-8 pt-3 md:p-4">
                <motion.div
                  layout
                  className="rounded-2xl border border-primary/22 bg-background/80 p-[1px] shadow-[0_0_52px_-10px_color-mix(in_oklab,var(--primary)_36%,transparent),inset_0_1px_0_0_rgba(255,255,255,0.1)]"
                >
                  <div className="rounded-[15px] border border-border/80 bg-muted/75 p-3 md:p-4">
                    <DynamicUIRenderer
                      payload={liveBlocks}
                      onAction={onAction}
                      surface={a2uiSurface === "supplier" ? "supplier" : "onboarding"}
                    />
                  </div>
                </motion.div>
              </div>
            </ScrollArea>
          </motion.div>
        ) : (
          <motion.div
            key="idle"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.35, ease }}
            className="flex min-h-0 flex-1 flex-col items-stretch justify-start p-3 md:p-4"
          >
            <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-border/80 bg-muted/40 p-4 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
              <Sparkles className="mx-auto h-7 w-7 text-primary/80" />
              <p className="mt-4 text-sm font-semibold tracking-tight text-foreground/95">
                Nothing to fill in right now
              </p>
              <p className="mt-2 type-secondary max-w-[280px]">
                Follow the messages on the left. When we need a choice or a form,
                this panel will open here.
              </p>
              <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-border/70 bg-muted/65 py-3.5 px-3">
                <Check className="h-4 w-4 shrink-0 text-emerald-400/90" />
                <div className="min-w-0 text-left">
                  <p className="type-label">Current focus</p>
                  <p className="mt-1 text-sm font-medium text-foreground/90">
                    Step {stepNum} of {stepTotal} — {stepTitle}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Connector hint between chat and panel (rendered by parent). */
export function GuidedPanelConnector({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <motion.div
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0 }}
      className="pointer-events-none hidden w-7 shrink-0 flex-col items-center justify-center lg:flex"
      aria-hidden
    >
      <ArrowRight className="h-5 w-5 text-primary/55" />
    </motion.div>
  );
}
