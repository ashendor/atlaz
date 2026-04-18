"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AmbientBackground } from "@/components/shell/ambient-background";
import { AgentActivityStrip } from "@/components/workspace/agent-activity-strip";
import { AgentConversationPanel } from "@/components/workspace/agent-conversation-panel";
import { WorkspaceComposer } from "@/components/workspace/workspace-composer";
import { A2UIDynamicPanel } from "@/components/workspace/a2ui-dynamic-panel";
import { GuidedPanelConnector } from "@/components/workspace/scf-onboarding-surface";
import { OnboardingWorkspaceHeader } from "@/components/onboarding/onboarding-header";
import { OnboardingSidebar } from "@/components/onboarding/onboarding-sidebar";
import { OnboardingStageStrip } from "@/components/onboarding/onboarding-stage-strip";
import {
  OnboardingWorkspaceProvider,
  useOnboardingWorkspace,
} from "@/components/onboarding/onboarding-workspace-provider";
import { useAgentStream } from "@/components/workspace/agent-stream-provider";
import { onboardingNeedsUserAction } from "@/lib/onboarding/onboarding-action-surface";
import { useCallback, useMemo } from "react";

export function OnboardingWorkspaceView() {
  return (
    <OnboardingWorkspaceProvider>
      <OnboardingWorkspaceBody />
    </OnboardingWorkspaceProvider>
  );
}

function OnboardingWorkspaceBody() {
  const { state, runMockUserTurn, playbackActive } = useAgentStream();
  const {
    stage,
    entity,
    programLabel,
    entityName,
    progressPercent,
    riskLevel,
    onA2UIAction,
  } = useOnboardingWorkspace();

  const streaming =
    playbackActive ||
    state.isStreaming ||
    state.messages.some((m) => m.isStreaming);

  const needsUserAction = useMemo(
    () => onboardingNeedsUserAction(state.a2uiBlocks),
    [state.a2uiBlocks],
  );

  const handleSend = useCallback(
    async (text: string) => {
      await runMockUserTurn(text);
    },
    [runMockUserTurn],
  );

  return (
    /* Viewport root: fills `page.tsx` flex child; never scrolls — clips to shell */
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      <AmbientBackground variant="workspace" />
      {/* Non-scrolling: top command header */}
      <OnboardingWorkspaceHeader
        entityName={entityName}
        entityType={entity}
        programLabel={programLabel}
        riskLevel={riskLevel}
        progressPercent={progressPercent}
      />
      {/* Main row: left rail (fixed in viewport) + primary column */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left sidebar: internal ScrollArea only; rail does not extend the page */}
        <OnboardingSidebar />
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* Non-scrolling: pipeline / stage strip */}
          <OnboardingStageStrip stage={stage} />
          {/* Non-scrolling: agent activity strip */}
          <AgentActivityStrip
            mode="guided"
            phase={state.agentPhase}
            tools={[]}
            activitySummary={state.activitySummary}
          />
          {/* Main workspace row: center column + right A2UI rail */}
          <motion.div
            className="relative flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row"
          >
            {/* Center: guided chat — dimmed slightly when the right rail needs input */}
            <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              {needsUserAction ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="pointer-events-none absolute inset-0 z-[4] bg-muted/55"
                  aria-hidden
                />
              ) : null}
              <div className="pointer-events-none absolute inset-0 bg-primary/[0.035]" />
              <div className="relative z-[5] flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <AgentConversationPanel
                  messages={state.messages}
                  isStreaming={streaming}
                  hideSystemMessages
                />
                <WorkspaceComposer
                  onSend={handleSend}
                  disabled={streaming}
                  placeholder="Type a question or reply…"
                />
              </div>
            </div>
            <GuidedPanelConnector
              visible={needsUserAction && state.a2uiRailVisible}
            />
            <AnimatePresence mode="popLayout" initial={false}>
              {state.a2uiRailVisible ? (
                <motion.div
                  key="onboarding-a2ui-rail"
                  initial={{ opacity: 0, x: 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                  className="flex min-h-0 min-w-0 flex-col lg:max-w-[min(640px,100%)] lg:flex-[0_0_min(600px,46vw)]"
                >
                  <A2UIDynamicPanel
                    variant="onboarding"
                    liveBlocks={state.a2uiBlocks}
                    onAction={onA2UIAction}
                    needsUserAction={needsUserAction}
                    stage={stage}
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
