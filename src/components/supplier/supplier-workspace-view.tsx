"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import { AmbientBackground } from "@/components/shell/ambient-background";
import { AgentActivityStrip } from "@/components/workspace/agent-activity-strip";
import { AgentConversationPanel } from "@/components/workspace/agent-conversation-panel";
import { WorkspaceComposer } from "@/components/workspace/workspace-composer";
import { A2UIDynamicPanel } from "@/components/workspace/a2ui-dynamic-panel";
import { GuidedPanelConnector } from "@/components/workspace/scf-onboarding-surface";
import { OnboardingSidebar } from "@/components/onboarding/onboarding-sidebar";
import {
  SupplierWorkspaceProvider,
  useSupplierWorkspace,
  useSupplierStageStripProps,
} from "@/components/supplier/supplier-workspace-provider";
import { useAgentStream } from "@/components/workspace/agent-stream-provider";
import { supplierNeedsUserAction } from "@/lib/a2ui/build-supplier-case-a2ui";
import { useCallback, useMemo, useState } from "react";
import { OnboardingWorkspaceHeader } from "@/components/onboarding/onboarding-header";
import { readApiError } from "@/lib/supplier/api-client";
import { cn } from "@/lib/utils";

export function SupplierWorkspaceView({ caseId }: { caseId: string }) {
  return (
    <SupplierWorkspaceProvider caseId={caseId}>
      <SupplierWorkspaceBody />
    </SupplierWorkspaceProvider>
  );
}

function SupplierWorkspaceBody() {
  const { state, dispatch } = useAgentStream();
  const {
    full,
    onA2UIAction,
    busy,
    caseId,
    refresh,
    loadStatus,
    loadError,
    actionBanner,
    dismissActionBanner,
  } = useSupplierWorkspace();
  const strip = useSupplierStageStripProps(full);
  const [sendError, setSendError] = useState<string | null>(null);

  const streaming =
    state.isStreaming || state.messages.some((m) => m.isStreaming);

  const needsUserAction = useMemo(
    () => supplierNeedsUserAction(state.a2uiBlocks),
    [state.a2uiBlocks],
  );

  const progressPercent =
    full && strip.total > 0
      ? Math.round((strip.step / strip.total) * 100)
      : 0;

  const handleSend = useCallback(
    async (text: string) => {
      setSendError(null);
      const runId = `run_${Date.now()}`;
      dispatch({ kind: "run_started", runId });
      try {
        const res = await fetch(`/api/supplier/cases/${caseId}/agent`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text }),
        });
        if (!res.ok) {
          setSendError(await readApiError(res));
          return;
        }
        await refresh({ silent: true });
      } catch (e) {
        setSendError(e instanceof Error ? e.message : "Request failed");
      } finally {
        dispatch({ kind: "run_finished", runId });
      }
    },
    [caseId, dispatch, refresh],
  );

  const loadingCase = loadStatus === "loading" || loadStatus === "idle";
  const failedCase = loadStatus === "error";

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      <AmbientBackground variant="workspace" />
      <OnboardingWorkspaceHeader
        entityName={full?.supplier.legal_name?.trim() || "Supplier"}
        entityType="supplier"
        programLabel="Invoice discounting"
        riskLevel={
          full?.eligibility?.status === "not_eligible" ? "elevated" : "low"
        }
        progressPercent={progressPercent}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <OnboardingSidebar />
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <AnimatePresence>
            {actionBanner ? (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className={cn(
                  "relative z-10 flex shrink-0 items-center gap-2 border-b px-4 py-2.5 text-sm md:px-6",
                  actionBanner.kind === "success"
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-50/95"
                    : "border-rose-500/25 bg-rose-500/10 text-rose-50/95",
                )}
              >
                {actionBanner.kind === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <p className="min-w-0 flex-1 leading-snug">{actionBanner.message}</p>
                <button
                  type="button"
                  onClick={dismissActionBanner}
                  className="focus-ring-premium rounded-md p-1 opacity-80 hover:opacity-100"
                  aria-label="Dismiss"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="shrink-0 border-b border-border/70 bg-muted/50 px-4 py-2.5 md:px-6">
            {loadingCase ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading your case…
              </div>
            ) : failedCase ? (
              <p className="text-xs text-rose-200/90">
                {loadError ?? "Could not load this case."}
              </p>
            ) : (
              <p className="text-sm font-medium text-muted-foreground">
                Step {strip.step} of {strip.total} — {strip.title}
                {strip.next ? (
                  <span className="text-muted-foreground/80">
                    {" "}
                    · Next: {strip.next}
                  </span>
                ) : null}
              </p>
            )}
          </div>
          <AgentActivityStrip
            mode="supplier"
            phase={state.agentPhase}
            tools={[]}
            activitySummary={state.activitySummary}
          />
          <motion.div className="relative flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
            <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              {needsUserAction && !failedCase ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="pointer-events-none absolute inset-0 z-[4] bg-muted/55"
                  aria-hidden
                />
              ) : null}
              <div className="pointer-events-none absolute inset-0 bg-primary/[0.035]" />
              <div className="relative z-[5] flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                {loadingCase ? (
                  <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-6 py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary/80" />
                    <p className="text-center text-sm text-muted-foreground">
                      Syncing your onboarding case…
                    </p>
                  </div>
                ) : failedCase ? (
                  <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-6 py-12">
                    <p className="max-w-md text-center text-sm text-muted-foreground">
                      Fix your Supabase connection or case ID, then retry.
                    </p>
                  </div>
                ) : (
                  <AgentConversationPanel
                    messages={state.messages}
                    isStreaming={streaming}
                    hideSystemMessages
                    resetKey={caseId}
                  />
                )}
                {sendError ? (
                  <p className="shrink-0 border-t border-rose-500/20 bg-rose-950/20 px-4 py-2 text-xs text-rose-200/90 md:px-6">
                    {sendError}
                  </p>
                ) : null}
                <WorkspaceComposer
                  onSend={handleSend}
                  disabled={streaming || busy || loadingCase || failedCase}
                  placeholder={
                    failedCase
                      ? "Resolve the error above to continue…"
                      : "Ask the guide for help…"
                  }
                />
              </div>
            </div>
            <GuidedPanelConnector
              visible={
                needsUserAction && !failedCase && state.a2uiRailVisible
              }
            />
            <AnimatePresence mode="popLayout" initial={false}>
              {!failedCase && state.a2uiRailVisible ? (
                <motion.div
                  key="supplier-a2ui-rail"
                  initial={{ opacity: 0, x: 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                  className="flex min-h-0 min-w-0 flex-col lg:max-w-[min(640px,100%)] lg:flex-[0_0_min(600px,46vw)]"
                >
                  <A2UIDynamicPanel
                    variant="supplier"
                    liveBlocks={state.a2uiBlocks}
                    onAction={onA2UIAction}
                    needsUserAction={needsUserAction && !failedCase}
                    stage={1}
                    supplierMeta={{
                      step: strip.step,
                      total: strip.total,
                      title: strip.title,
                    }}
                  />
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
