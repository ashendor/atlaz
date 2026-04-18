"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Loader2, CheckCircle2, CircleDashed, Wrench } from "lucide-react";
import type { AgentPhase } from "@/lib/ag-ui/workspace-types";
import type { ToolActivity } from "@/lib/ag-ui/workspace-types";
import { cn } from "@/lib/utils";
import {
  guidedActivityLine,
  supplierActivityLine,
} from "@/lib/onboarding/onboarding-action-surface";

const ease = [0.16, 1, 0.3, 1] as const;

export function AgentActivityStrip({
  phase,
  tools,
  activitySummary,
  mode = "default",
}: {
  phase: AgentPhase;
  tools: ToolActivity[];
  /** Latest lifecycle / AG-UI status line (mock engine or real transport). */
  activitySummary?: string | null;
  /** `guided`: onboarding copy helpers. `supplier`: server-backed summary only. */
  mode?: "default" | "guided" | "supplier";
}) {
  if (mode === "supplier") {
    const line = supplierActivityLine(phase, activitySummary);
    const busy = phase === "thinking" || phase === "tool_running";
    return (
      <div className="relative shrink-0 border-b border-border/65 bg-muted/30 px-4 py-2.5 shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_5%,transparent)] md:px-6">
        <div className="relative flex items-center gap-3">
          {busy ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary/85" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-muted-foreground/50" />
          )}
          <p className="min-w-0 flex-1 text-sm leading-relaxed text-muted-foreground">
            {line}
            {busy ? (
              <span
                className="ml-1 inline-block h-3 w-12 animate-pulse rounded-sm bg-muted-foreground/20 align-middle opacity-80"
                aria-hidden
              />
            ) : null}
          </p>
        </div>
      </div>
    );
  }

  if (mode === "guided") {
    const line = guidedActivityLine(phase, activitySummary);
    const busy = phase === "thinking" || phase === "tool_running";
    return (
      <div className="relative shrink-0 border-b border-border/65 bg-muted/30 px-4 py-2.5 shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_5%,transparent)] md:px-6">
        <div className="relative flex items-center gap-3">
          {busy ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary/85" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-muted-foreground/50" />
          )}
          <p className="min-w-0 flex-1 text-sm leading-relaxed text-muted-foreground">
            {line}
            {busy ? (
              <span
                className="ml-1 inline-block h-3 w-12 animate-pulse rounded-sm bg-muted-foreground/20 align-middle opacity-80"
                aria-hidden
              />
            ) : null}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative shrink-0 space-y-3.5 border-b border-border/65 bg-muted/30 px-4 py-3.5 shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_5%,transparent)] md:px-6">
      <div className="hairline-top absolute top-0 right-8 left-8 opacity-35" />
      <div className="relative flex flex-wrap items-center gap-2.5">
        <PhasePill phase={phase} />
        <span className="max-w-[min(100%,520px)] text-xs font-medium leading-snug text-muted-foreground">
          {activitySummary ?? "Connect a transport to stream tool runs and status here."}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <AnimatePresence mode="popLayout">
          {tools.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.35, ease }}
              className={cn(
                "flex min-w-[210px] max-w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]",
                t.phase === "running" &&
                  "border-primary/28 bg-primary/10 glow-ring-soft",
                t.phase === "completed" &&
                  "border-emerald-400/18 bg-emerald-500/10",
                t.phase === "queued" &&
                  "border-border/80 bg-muted/45",
              )}
            >
              <ToolIcon phase={t.phase} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-xs font-medium tracking-tight text-foreground/90">
                  {t.name}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {t.detail}
                </p>
                {t.latencyMs != null ? (
                  <p className="type-mono-caps mt-1.5 opacity-80">
                    {t.latencyMs}ms
                  </p>
                ) : null}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function PhasePill({ phase }: { phase: AgentPhase }) {
  const label =
    phase === "thinking"
      ? "Program reasoning"
      : phase === "tool_running"
        ? "Tool run"
        : phase === "tool_completed"
          ? "Gate complete"
          : "Idle";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold tracking-wide shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]",
        phase === "thinking" &&
          "border-cyan-400/22 bg-cyan-500/10 text-cyan-50/95",
        phase === "tool_running" &&
          "border-primary/22 bg-primary/12 text-foreground/95",
        phase === "tool_completed" &&
          "border-emerald-400/22 bg-emerald-500/12 text-emerald-50/95",
        phase === "idle" &&
          "border-border bg-white/[0.04] text-muted-foreground",
      )}
    >
      {phase === "thinking" || phase === "tool_running" ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin opacity-90" />
      ) : phase === "tool_completed" ? (
        <CheckCircle2 className="h-3.5 w-3.5 opacity-90" />
      ) : (
        <CircleDashed className="h-3.5 w-3.5 opacity-80" />
      )}
      {label}
    </span>
  );
}

function ToolIcon({ phase }: { phase: ToolActivity["phase"] }) {
  if (phase === "running") {
    return (
      <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary drop-shadow-[0_0_8px_color-mix(in_oklab,var(--primary)_50%,transparent)]" />
    );
  }
  if (phase === "completed") {
    return <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300/95" />;
  }
  if (phase === "queued") {
    return (
      <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/75" />
    );
  }
  return <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-rose-300/90" />;
}
