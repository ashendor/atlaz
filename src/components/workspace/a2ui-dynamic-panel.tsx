"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { LayoutGrid, PanelRight } from "lucide-react";
import { DynamicRenderer } from "@/components/a2ui/dynamic-renderer";
import { DynamicUIRenderer } from "@/components/a2ui/dynamic-ui-renderer";
import { ScfOnboardingSurface } from "@/components/workspace/scf-onboarding-surface";
import type { DynamicUIAction } from "@/lib/a2ui/dynamic/actions";
import { dynamicJsonSamples } from "@/lib/a2ui/dynamic/samples";
import type { A2UIUserAction } from "@/lib/onboarding/a2ui-actions";
import type { OnboardingStageId } from "@/lib/onboarding/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { A2UIBlock } from "@/lib/a2ui/schema";
import { demoA2UICatalog } from "@/lib/demo/workspace-demo-catalog";
import { cn } from "@/lib/utils";

function logJsonAction(action: DynamicUIAction) {
  if (process.env.NODE_ENV === "development") {
    console.info("[A2UI JSON]", action);
  }
}

function JsonDrivenSamples({ scrollAreaClassName }: { scrollAreaClassName: string }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden px-2 pt-1 pb-2">
      <p className="type-label px-1">
        Sample A2UI payloads · Buyer · Supplier · Funder · Program
      </p>
      <Tabs
        defaultValue="supplier"
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden"
      >
        <TabsList className="flex h-auto min-h-0 flex-wrap gap-1 rounded-xl border border-border/80 bg-black/26 p-1 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
          {(
            [
              ["supplier", "Supplier"],
              ["buyer", "Buyer"],
              ["funder", "Funder"],
              ["program", "Program"],
            ] as const
          ).map(([key, label]) => (
            <TabsTrigger
              key={key}
              value={key}
              className={cn(
                "focus-ring-premium rounded-lg px-2.5 py-1.5 text-xs font-semibold tracking-wide transition-colors duration-200",
                "data-[state=active]:bg-muted/70 data-[state=active]:text-foreground data-[state=active]:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]",
                "data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground/85",
              )}
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {(
          [
            ["supplier", dynamicJsonSamples.supplier],
            ["buyer", dynamicJsonSamples.buyer],
            ["funder", dynamicJsonSamples.funder],
            ["program", dynamicJsonSamples.program],
          ] as const
        ).map(([key, payload]) => (
          <TabsContent
            key={key}
            value={key}
            className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
          >
            <ScrollArea
              className={cn("min-h-0 flex-1 overflow-hidden", scrollAreaClassName)}
            >
              <DynamicRenderer payload={payload} onAction={logJsonAction} />
            </ScrollArea>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

/**
 * Right rail: `liveBlocks` are driven by AG-UI-mapped `a2ui_document` events
 * (see `AgentStreamProvider`). Catalog tab shows the static reference set.
 */
export function A2UIDynamicPanel({
  title = "Program rail",
  subtitle,
  liveBlocks,
  onAction,
  variant = "default",
  /** Guided onboarding: expands when the user must act on the right. */
  needsUserAction = true,
  stage = 1,
  /** Real supplier onboarding: interactive A2UI + optional step label. */
  a2uiSurface = "onboarding",
  supplierMeta,
}: {
  title?: string;
  subtitle?: ReactNode;
  liveBlocks: A2UIBlock[];
  onAction?: (action: A2UIUserAction) => void;
  variant?: "default" | "onboarding" | "supplier";
  needsUserAction?: boolean;
  stage?: OnboardingStageId;
  a2uiSurface?: "onboarding" | "supplier";
  supplierMeta?: { step: number; total: number; title: string };
}) {
  const catalog = demoA2UICatalog;
  const defaultSubtitle = (
    <>
      Panels from{" "}
      <code className="rounded bg-muted/60 px-1 font-mono text-xs">
        a2ui_document
      </code>{" "}
      — eligibility, KYC packet, approval packet
    </>
  );

  /** Padding only — height comes from flex parents (`min-h-0` + `flex-1`). */
  const panelScrollPadding = "px-3 pb-5 pt-3 md:px-4";

  return (
    <motion.section
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "glass-rail relative flex min-h-0 w-full min-w-0 flex-col overflow-hidden",
        variant === "onboarding" || variant === "supplier"
          ? needsUserAction
            ? "flex-1 transition-[flex-basis] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] lg:max-w-[min(600px,100%)] lg:flex-[1_1_min(560px,44vw)]"
            : "flex-1 transition-[flex-basis] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] lg:max-w-[min(480px,100%)] lg:flex-[0_1_min(440px,40vw)]"
          : "flex-1 lg:w-[min(560px,44vw)] lg:max-w-[600px] lg:flex-none lg:shrink-0 xl:w-[600px]",
      )}
    >
      <div
        className="pointer-events-none absolute top-0 bottom-0 left-0 w-px bg-border/55"
        aria-hidden
      />

      {variant === "onboarding" || variant === "supplier" ? null : (
        <div className="relative shrink-0 border-b border-border/70 px-4 py-4 shadow-[inset_0_-1px_0_0_color-mix(in_oklab,var(--foreground)_5%,transparent)] md:px-5">
          <div className="hairline-top absolute top-0 right-0 left-0 opacity-40" />
          <div className="flex items-start gap-3">
            <span className="group/panelico mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/55 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1),0_8px_28px_-16px_color-mix(in_oklab,var(--primary)_35%,transparent)] transition-[box-shadow,transform] duration-300 ease-command hover:scale-[1.02] hover:shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_12%,transparent),0_12px_36px_-18px_color-mix(in_oklab,var(--primary)_40%,transparent)]">
              <PanelRight className="h-[18px] w-[18px] text-primary transition-transform duration-300 group-hover/panelico:scale-105" />
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="type-panel-title text-foreground/95">
                {title}
              </p>
              <p className="type-secondary mt-0.5 leading-snug">
                {subtitle ?? defaultSubtitle}
              </p>
            </div>
            <LayoutGrid
              className="mt-1 h-4 w-4 shrink-0 text-muted-foreground/60"
              aria-hidden
            />
          </div>
        </div>
      )}

      {variant === "onboarding" || variant === "supplier" ? (
        <ScfOnboardingSurface
          liveBlocks={liveBlocks}
          onAction={onAction}
          needsUserAction={needsUserAction}
          stage={stage}
          a2uiSurface={variant === "supplier" ? "supplier" : a2uiSurface}
          supplierMeta={supplierMeta}
        />
      ) : (
        <Tabs
          defaultValue="live"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <TabsList className="relative mx-3 mt-3 shrink-0 grid w-auto grid-cols-3 gap-1 rounded-xl border border-border/80 bg-muted/58 p-1 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
            <TabsTrigger
              value="live"
              className={cn(
                "focus-ring-premium rounded-lg py-2 text-xs font-semibold tracking-wide transition-all duration-200",
                "data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14)]",
                "data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground/90",
              )}
            >
              Live
            </TabsTrigger>
            <TabsTrigger
              value="catalog"
              className={cn(
                "focus-ring-premium rounded-lg py-2 text-xs font-semibold tracking-wide transition-all duration-200",
                "data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14)]",
                "data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground/90",
              )}
            >
              Reference
            </TabsTrigger>
            <TabsTrigger
              value="json"
              className={cn(
                "focus-ring-premium rounded-lg py-2 text-xs font-semibold tracking-wide transition-all duration-200",
                "data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14)]",
                "data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground/90",
              )}
            >
              A2UI JSON
            </TabsTrigger>
          </TabsList>
          <TabsContent
            value="live"
            className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
          >
            <ScrollArea
              className={cn("min-h-0 flex-1 overflow-hidden", panelScrollPadding)}
            >
              <DynamicUIRenderer payload={liveBlocks} onAction={onAction} />
            </ScrollArea>
          </TabsContent>
          <TabsContent
            value="catalog"
            className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
          >
            <ScrollArea
              className={cn("min-h-0 flex-1 overflow-hidden", panelScrollPadding)}
            >
              <DynamicUIRenderer payload={catalog} />
            </ScrollArea>
          </TabsContent>
          <TabsContent
            value="json"
            className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
          >
            <JsonDrivenSamples scrollAreaClassName={panelScrollPadding} />
          </TabsContent>
        </Tabs>
      )}
    </motion.section>
  );
}
