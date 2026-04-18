"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AmbientBackground } from "@/components/shell/ambient-background";
import { WorkspaceHeader } from "@/components/workspace/workspace-header";
import { WorkspaceSidebar } from "@/components/workspace/workspace-sidebar";
import { AgentActivityStrip } from "@/components/workspace/agent-activity-strip";
import { AgentConversationPanel } from "@/components/workspace/agent-conversation-panel";
import { WorkspaceComposer } from "@/components/workspace/workspace-composer";
import { A2UIDynamicPanel } from "@/components/workspace/a2ui-dynamic-panel";
import {
  AgentStreamProvider,
  useAgentStream,
} from "@/components/workspace/agent-stream-provider";
import type { ToolActivity } from "@/lib/ag-ui/workspace-types";

const workspacePreviewEnv = {
  label: "Preview",
  region: "local",
  sessionId: "preview",
  model: "—",
} as const;

const workspacePreviewControl = {
  entityName: "Demo workspace",
  entityType: "Preview",
  programType: "AG-UI playground",
  onboardingStage: "Phase presets",
  riskRating: "",
  progressPercent: 0,
} as const;
import type { PhasePresetId } from "@/lib/ag-ui/phase-presets";
import { cn } from "@/lib/utils";

const phaseOptions: { id: PhasePresetId; label: string }[] = [
  { id: "idle", label: "Idle" },
  { id: "thinking", label: "Reasoning" },
  { id: "tool_running", label: "Tool run" },
  { id: "tool_completed", label: "Gate complete" },
  { id: "demo_form", label: "Demo · facility form" },
  { id: "demo_approval", label: "Demo · approval packet" },
];

export function WorkspaceView() {
  return (
    <AgentStreamProvider>
      <WorkspaceViewBody />
    </AgentStreamProvider>
  );
}

function WorkspaceViewBody() {
  const { state, runMockUserTurn, applyPhasePreset, playbackActive } =
    useAgentStream();
  const [presetTab, setPresetTab] = useState<PhasePresetId>("tool_running");

  const toolsList: ToolActivity[] = useMemo(
    () =>
      state.toolOrder
        .map((id) => state.tools[id])
        .filter((t): t is ToolActivity => Boolean(t)),
    [state.toolOrder, state.tools],
  );

  const streaming =
    playbackActive ||
    state.isStreaming ||
    state.messages.some((m) => m.isStreaming);

  const handleSend = useCallback(
    async (text: string) => {
      await runMockUserTurn(text);
    },
    [runMockUserTurn],
  );

  return (
    /* Viewport root: fills parent; never scrolls */
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      <AmbientBackground variant="workspace" />
      {/* Non-scrolling: header */}
      <WorkspaceHeader
        environmentLabel={workspacePreviewEnv.label}
        control={workspacePreviewControl}
        account={{ variant: "preview" }}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left sidebar: internal scroll only */}
        <WorkspaceSidebar />
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* Non-scrolling: pipeline / orchestration strip */}
          <div className="relative shrink-0 border-b border-border/65 bg-muted/30 px-3 py-2.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] md:px-5">
            <div className="hairline-top absolute top-0 right-4 left-4 opacity-45" />
            <div className="flex items-center gap-3 overflow-x-auto">
              <span className="type-label hidden shrink-0 text-muted-foreground/80 md:inline">
                Program phase preview
              </span>
              <div className="flex gap-1.5">
                {phaseOptions.map((opt) => (
                  <motion.button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPresetTab(opt.id);
                      applyPhasePreset(opt.id);
                    }}
                    whileTap={{ scale: 0.98 }}
                    className={cn(
                      "focus-ring-premium whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium tracking-wide transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      presetTab === opt.id
                        ? "border-primary/28 bg-primary/12 text-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1),0_10px_28px_-14px_color-mix(in_oklab,var(--primary)_32%,transparent)]"
                        : "border-border/80 bg-muted/42 text-muted-foreground hover:border-border hover:bg-muted/55 hover:text-foreground hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]",
                    )}
                  >
                    {opt.label}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
          {/* Non-scrolling: activity strip */}
          <AgentActivityStrip
            phase={state.agentPhase}
            tools={toolsList}
            activitySummary={state.activitySummary}
          />
          <motion.div
            className="relative flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row"
          >
            <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <div className="pointer-events-none absolute inset-0 bg-primary/[0.04]" />
              {/* Scrollable center stream */}
              <AgentConversationPanel
                messages={state.messages}
                isStreaming={streaming}
              />
              {/* Non-scrolling: composer */}
              <WorkspaceComposer onSend={handleSend} disabled={streaming} />
            </div>
            <AnimatePresence mode="popLayout" initial={false}>
              {state.a2uiRailVisible ? (
                <motion.div
                  key="workspace-a2ui-rail"
                  initial={{ opacity: 0, x: 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                  className="flex min-h-0 min-w-0 flex-col lg:max-w-[min(640px,100%)] lg:flex-[0_0_min(600px,46vw)]"
                >
                  <A2UIDynamicPanel
                    title={
                      presetTab === "demo_form"
                        ? "Facility form · A2UI"
                        : presetTab === "demo_approval"
                          ? "Approval packet · A2UI"
                          : "Program rail"
                    }
                    liveBlocks={state.a2uiBlocks}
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
