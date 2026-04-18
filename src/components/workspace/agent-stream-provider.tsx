"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import type { AgentDomainEvent, AgentWorkspaceState, TimedAgentEvent } from "@/lib/ag-ui/types";
import { reduceAgentWorkspace } from "@/lib/ag-ui/reducer";
import { createInitialAgentWorkspace } from "@/lib/ag-ui/initial-state";
import { buildUserMessageTurnTimeline } from "@/lib/ag-ui/mock-timeline";
import {
  buildPhasePresetSnapshot,
  type PhasePresetId,
} from "@/lib/ag-ui/phase-presets";

type AgentStreamContextValue = {
  state: AgentWorkspaceState;
  dispatch: (event: AgentDomainEvent) => void;
  /** Low-level: replay a timed script (mock) or forward parsed AG-UI events. */
  playTimed: (steps: TimedAgentEvent[]) => Promise<void>;
  /** End-to-end mock user turn (streams text + tools + A2UI). */
  runMockUserTurn: (text: string) => Promise<void>;
  /** Preview strip: hydrate tools + A2UI from a named phase. */
  applyPhasePreset: (phase: PhasePresetId) => void;
  playbackActive: boolean;
};

const AgentStreamContext = createContext<AgentStreamContextValue | null>(null);

export function AgentStreamProvider({
  children,
  createInitialWorkspace,
}: {
  children: React.ReactNode;
  /** When set, seeds the workspace (e.g. onboarding command center). */
  createInitialWorkspace?: () => AgentWorkspaceState;
}) {
  const [state, dispatch] = useReducer(
    reduceAgentWorkspace,
    createInitialWorkspace,
    (init) => init?.() ?? createInitialAgentWorkspace(),
  );
  const playingRef = useRef(false);
  const [playbackActive, setPlaybackActive] = useState(false);

  /** AG-UI: replay timed events or forward parsed domain events from SSE/WebSocket into the reducer. */
  const playTimed = useCallback(async (steps: TimedAgentEvent[]) => {
    if (playingRef.current) return;
    playingRef.current = true;
    setPlaybackActive(true);
    try {
      for (const step of steps) {
        await new Promise((r) => setTimeout(r, step.delayMs));
        dispatch(step.event);
      }
    } finally {
      playingRef.current = false;
      setPlaybackActive(false);
    }
  }, []);

  const runMockUserTurn = useCallback(
    async (text: string) => {
      const runId = `run_${Date.now()}`;
      const assistantMessageId = `asst_${Date.now()}`;
      const steps = buildUserMessageTurnTimeline({
        userText: text,
        runId,
        assistantMessageId,
      });
      await playTimed(steps);
    },
    [playTimed],
  );

  const applyPhasePreset = useCallback((phase: PhasePresetId) => {
    const snap = buildPhasePresetSnapshot(phase);
    dispatch({
      kind: "activity_snapshot",
      tools: snap.tools,
      toolOrder: snap.toolOrder,
    });
    dispatch({ kind: "agent_phase", phase: snap.agentPhase });
    dispatch({
      kind: "a2ui_document",
      mode: "replace",
      blocks: snap.a2uiBlocks,
    });
  }, []);

  const value = useMemo<AgentStreamContextValue>(
    () => ({
      state,
      dispatch,
      playTimed,
      runMockUserTurn,
      applyPhasePreset,
      playbackActive,
    }),
    [state, playTimed, runMockUserTurn, applyPhasePreset, playbackActive],
  );

  return (
    <AgentStreamContext.Provider value={value}>
      {children}
    </AgentStreamContext.Provider>
  );
}

export function useAgentStream() {
  const ctx = useContext(AgentStreamContext);
  if (!ctx) {
    throw new Error("useAgentStream must be used within AgentStreamProvider");
  }
  return ctx;
}
