"use client";

/**
 * WorkspaceController — single persistent shell state.
 * ---------------------------------------------------------------------------
 * Server truth comes from GET /api/workspace/bootstrap (Access → Onboarding → Launcher → Execution).
 * Center commentary stream is driven only by POST /api/agent/run (plus controlled connectivity fallback).
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type {
  AuthPanelView,
  InvoiceRow,
  OrganisationRow,
  OrganisationParticipationRow,
  ProgrammeEnrolmentRow,
  UserProfileRow,
  WorkspaceMacroState,
  WorkspaceMode,
  WorkspaceOnboardingCaseRow,
} from "@/types/workspace";
import type {
  AgentCommentaryMessage,
  AgentTurnResponse,
  AgentTurnSource,
  AgentWorkspaceMode,
  CenterStreamEntry,
} from "@/lib/agents/types";
import { normalizeCommentaryMessage } from "@/lib/agents/commentary-normalize";

type BootstrapPayload = {
  mode: WorkspaceMode;
  profile: UserProfileRow | null;
  workspaceCase: WorkspaceOnboardingCaseRow | null;
  organisation: OrganisationRow | null;
  participations: OrganisationParticipationRow[];
  activeProgramme: ProgrammeEnrolmentRow | null;
  macroState: WorkspaceMacroState;
  invoices: InvoiceRow[];
  counterpartyCount: number;
  user?: { id: string; email?: string | null };
};

type WorkspaceControllerValue = {
  mode: WorkspaceMode;
  macroState: WorkspaceMacroState;
  session: Session | null;
  user: User | null;
  profile: UserProfileRow | null;
  workspaceCase: WorkspaceOnboardingCaseRow | null;
  organisation: OrganisationRow | null;
  participations: OrganisationParticipationRow[];
  activeProgramme: ProgrammeEnrolmentRow | null;
  invoices: InvoiceRow[];
  counterpartyCount: number;
  authPanel: AuthPanelView;
  loadError: string | null;
  busy: boolean;
  /** Agent-driven surface — last turn snapshot (A2UI, topBar, mode). */
  agentTurn: AgentTurnResponse | null;
  agentWorkspaceMode: AgentWorkspaceMode | null;
  agentSource: AgentTurnSource | null;
  agentError: string | null;
  agentLoading: boolean;
  /** Live center panel — user lines + agent commentary from the server only. */
  centerStream: CenterStreamEntry[];
  /** True after a connectivity / timeout fallback line was appended (cleared on next successful agent turn). */
  agentConnectivityFallback: boolean;
  setAuthPanel: (v: AuthPanelView) => void;
  refreshBootstrap: () => Promise<void>;
  refreshAgentTurn: (event?: {
    clientEvent?: "bootstrap" | "session_ready" | "after_action";
    action?: unknown;
  }) => Promise<void>;
  runAgentAction: (action: unknown) => Promise<{ ok: boolean; error?: string }>;
  sendUserMessage: (text: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const WorkspaceControllerContext = createContext<WorkspaceControllerValue | null>(
  null,
);

function appendAgentMessages(
  prev: CenterStreamEntry[],
  turn: AgentTurnResponse,
): CenterStreamEntry[] {
  const seen = new Set(
    prev
      .filter((e): e is Extract<CenterStreamEntry, { kind: "agent" }> => e.kind === "agent")
      .map((e) => e.message.id),
  );
  const add = turn.commentary
    .filter((m) => !seen.has(m.id))
    .map((message) => ({ kind: "agent" as const, message }));
  return [...prev, ...add];
}

function replaceStreamFromTurn(turn: AgentTurnResponse): CenterStreamEntry[] {
  return turn.commentary.map((message) => ({ kind: "agent" as const, message }));
}

function connectivityFallbackMessage(): AgentCommentaryMessage {
  return {
    id: `fallback-${globalThis.crypto.randomUUID()}`,
    agent: "workspace",
    type: "error",
    content: "We're having trouble reaching the system. Please try again.",
    timestamp: new Date().toISOString(),
    delivery: "fallback",
  };
}

async function fetchBootstrap(accessToken: string): Promise<BootstrapPayload> {
  const res = await fetch("/api/workspace/bootstrap", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(j.error ?? "bootstrap_failed");
  }
  return res.json() as Promise<BootstrapPayload>;
}

async function fetchAgentRun(
  accessToken: string | undefined,
  event?: {
    clientEvent?: "bootstrap" | "session_ready" | "after_action" | "user_message";
    action?: unknown;
    userMessage?: string;
  },
  options?: { includeBootstrap?: boolean },
): Promise<{
  turn: AgentTurnResponse;
  bootstrap?: BootstrapPayload;
}> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const res = await fetch("/api/agent/run", {
    method: "POST",
    headers,
    body: JSON.stringify({
      event: {
        clientEvent: event?.clientEvent ?? "bootstrap",
        action: event?.action,
        ...(event?.userMessage ? { userMessage: event.userMessage } : {}),
      },
      action: event?.action,
      userMessage: event?.userMessage,
      includeBootstrap: options?.includeBootstrap ?? false,
    }),
  });

  if (res.status === 503) {
    const j = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
    if (j.code === "TIMEOUT" || j.error === "agent_timeout") {
      throw new Error("agent_timeout");
    }
    throw new Error(j.error ?? "agent_unavailable");
  }

  const data = (await res.json()) as {
    ok?: boolean;
    error?: string;
    source: AgentTurnSource;
    workspaceMode: AgentTurnResponse["workspaceMode"];
    commentary?: Array<
      AgentCommentaryMessage & {
        id?: string;
        delivery?: AgentCommentaryMessage["delivery"];
        sourceAgent?: AgentCommentaryMessage["agent"] | "system";
      }
    >;
    centerMessage: string;
    centerContextSummary?: string | null;
    a2ui?: AgentTurnResponse["a2ui"];
    topBar?: AgentTurnResponse["topBar"];
    roleContextHint?: string | null;
    nextAction?: AgentTurnResponse["nextAction"];
    meta?: AgentTurnResponse["meta"];
    bootstrap?: BootstrapPayload;
  };

  if (!res.ok || data.ok === false) {
    throw new Error(data.error ?? "agent_run_failed");
  }

  const commentary: AgentCommentaryMessage[] =
    data.commentary && data.commentary.length > 0
      ? data.commentary.map((m, i) => normalizeCommentaryMessage(m, i, data.source))
      : data.centerMessage?.trim()
        ? [
            {
              id: `legacy-${globalThis.crypto.randomUUID()}`,
              agent: "workspace",
              type: "guidance",
              content: data.centerMessage,
              timestamp: new Date().toISOString(),
              delivery: "agent",
            },
          ]
        : [];

  const turn: AgentTurnResponse = {
    source: data.source,
    workspaceMode: data.workspaceMode,
    commentary,
    centerMessage: data.centerMessage?.trim() || commentary[0]?.content || "",
    centerContextSummary: data.centerContextSummary ?? undefined,
    a2ui: data.a2ui,
    topBar: data.topBar ?? undefined,
    roleContextHint: data.roleContextHint ?? undefined,
    nextAction: data.nextAction ?? undefined,
    meta: data.meta,
  };

  return { turn, bootstrap: data.bootstrap };
}

export function WorkspaceControllerProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<WorkspaceMode>("unauthenticated");
  const [macroState, setMacroState] = useState<WorkspaceMacroState>("access");
  const [profile, setProfile] = useState<UserProfileRow | null>(null);
  const [workspaceCase, setWorkspaceCase] =
    useState<WorkspaceOnboardingCaseRow | null>(null);
  const [organisation, setOrganisation] = useState<OrganisationRow | null>(null);
  const [participations, setParticipations] = useState<OrganisationParticipationRow[]>(
    [],
  );
  const [activeProgramme, setActiveProgramme] =
    useState<ProgrammeEnrolmentRow | null>(null);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [counterpartyCount, setCounterpartyCount] = useState(0);
  const [authPanel, setAuthPanel] = useState<AuthPanelView>("login");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [agentTurn, setAgentTurn] = useState<AgentTurnResponse | null>(null);
  const [agentWorkspaceMode, setAgentWorkspaceMode] = useState<AgentWorkspaceMode | null>(
    null,
  );
  const [agentSource, setAgentSource] = useState<AgentTurnSource | null>(null);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentLoading, setAgentLoading] = useState(true);
  const [centerStream, setCenterStream] = useState<CenterStreamEntry[]>([]);
  const [agentConnectivityFallback, setAgentConnectivityFallback] = useState(false);

  const applyBootstrap = useCallback((data: BootstrapPayload) => {
    setMode(data.mode);
    setProfile(data.profile);
    setWorkspaceCase(data.workspaceCase);
    setOrganisation(data.organisation);
    setParticipations(data.participations ?? []);
    setActiveProgramme(data.activeProgramme);
    setMacroState(data.macroState ?? "access");
    setInvoices(data.invoices ?? []);
    setCounterpartyCount(data.counterpartyCount ?? 0);
  }, []);

  const clearBootstrap = useCallback(() => {
    setMode("unauthenticated");
    setMacroState("access");
    setProfile(null);
    setWorkspaceCase(null);
    setOrganisation(null);
    setParticipations([]);
    setActiveProgramme(null);
    setInvoices([]);
    setCounterpartyCount(0);
    setAgentTurn(null);
    setAgentWorkspaceMode(null);
    setAgentSource(null);
    setAgentError(null);
    setCenterStream([]);
    setAgentConnectivityFallback(false);
  }, []);

  const applySuccessfulTurn = useCallback((turn: AgentTurnResponse) => {
    setAgentTurn(turn);
    setAgentWorkspaceMode(turn.workspaceMode);
    setAgentSource(turn.source);
    setAgentConnectivityFallback(false);
  }, []);

  const refreshAgentTurn = useCallback(
    async (event?: {
      clientEvent?: "bootstrap" | "session_ready" | "after_action";
      action?: unknown;
    }) => {
      const sb = getSupabaseBrowserClient();
      const {
        data: { session: s },
      } = await sb.auth.getSession();
      setAgentError(null);
      setAgentLoading(true);
      try {
        const { turn } = await fetchAgentRun(s?.access_token, event);
        applySuccessfulTurn(turn);
        setCenterStream(replaceStreamFromTurn(turn));
      } catch (e) {
        const msg = e instanceof Error ? e.message : "agent_failed";
        if (msg === "agent_timeout") {
          setAgentConnectivityFallback(true);
          setCenterStream((prev) => [
            ...prev,
            { kind: "agent", message: connectivityFallbackMessage() },
          ]);
        } else {
          setAgentError(msg);
          setAgentTurn(null);
          setAgentWorkspaceMode(null);
          setAgentSource(null);
        }
      } finally {
        setAgentLoading(false);
      }
    },
    [applySuccessfulTurn],
  );

  const runAgentAction = useCallback(
    async (action: unknown) => {
      const sb = getSupabaseBrowserClient();
      const {
        data: { session: s },
      } = await sb.auth.getSession();
      if (!s?.access_token) {
        return { ok: false as const, error: "not_signed_in" };
      }
      setAgentError(null);
      setAgentLoading(true);
      try {
        const { turn, bootstrap } = await fetchAgentRun(
          s.access_token,
          { clientEvent: "after_action", action },
          { includeBootstrap: true },
        );
        if (bootstrap) {
          applyBootstrap(bootstrap);
        }
        setSession(s);
        setUser(s.user ?? null);
        applySuccessfulTurn(turn);
        setCenterStream((prev) => appendAgentMessages(prev, turn));
        return { ok: true as const };
      } catch (e) {
        const msg = e instanceof Error ? e.message : "agent_failed";
        if (msg === "agent_timeout") {
          setAgentConnectivityFallback(true);
          setCenterStream((prev) => [
            ...prev,
            { kind: "agent", message: connectivityFallbackMessage() },
          ]);
        } else {
          setAgentError(msg);
        }
        return { ok: false as const, error: msg };
      } finally {
        setAgentLoading(false);
      }
    },
    [applyBootstrap, applySuccessfulTurn],
  );

  const sendUserMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const sb = getSupabaseBrowserClient();
      const {
        data: { session: s },
      } = await sb.auth.getSession();

      const userLineId = globalThis.crypto.randomUUID();
      setCenterStream((prev) => [
        ...prev,
        { kind: "user", id: userLineId, content: trimmed },
      ]);
      setAgentError(null);
      setAgentLoading(true);
      try {
        const { turn } = await fetchAgentRun(s?.access_token, {
          clientEvent: "user_message",
          userMessage: trimmed,
        });
        applySuccessfulTurn(turn);
        setCenterStream((prev) => appendAgentMessages(prev, turn));
      } catch (e) {
        const msg = e instanceof Error ? e.message : "agent_failed";
        if (msg === "agent_timeout") {
          setAgentConnectivityFallback(true);
          setCenterStream((prev) => [
            ...prev,
            { kind: "agent", message: connectivityFallbackMessage() },
          ]);
        } else {
          setAgentError(msg);
        }
      } finally {
        setAgentLoading(false);
      }
    },
    [applySuccessfulTurn],
  );

  const refreshBootstrap = useCallback(async () => {
    const sb = getSupabaseBrowserClient();
    const {
      data: { session: s },
    } = await sb.auth.getSession();
    setSession(s);
    setUser(s?.user ?? null);
    if (!s?.access_token) {
      clearBootstrap();
      await refreshAgentTurn({ clientEvent: "bootstrap" });
      return;
    }
    setBusy(true);
    setLoadError(null);
    try {
      const data = await fetchBootstrap(s.access_token);
      applyBootstrap(data);
      await refreshAgentTurn({ clientEvent: "bootstrap" });
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "load_failed");
      clearBootstrap();
    } finally {
      setBusy(false);
    }
  }, [applyBootstrap, clearBootstrap, refreshAgentTurn]);

  useEffect(() => {
    const sb = getSupabaseBrowserClient();
    void refreshBootstrap();
    const { data: sub } = sb.auth.onAuthStateChange(() => {
      void refreshBootstrap();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [refreshBootstrap]);

  const signOut = useCallback(async () => {
    const sb = getSupabaseBrowserClient();
    await sb.auth.signOut();
    setAuthPanel("login");
  }, []);

  const value = useMemo<WorkspaceControllerValue>(
    () => ({
      mode,
      macroState,
      session,
      user,
      profile,
      workspaceCase,
      organisation,
      participations,
      activeProgramme,
      invoices,
      counterpartyCount,
      authPanel,
      loadError,
      busy,
      agentTurn,
      agentWorkspaceMode,
      agentSource,
      agentError,
      agentLoading,
      centerStream,
      agentConnectivityFallback,
      setAuthPanel,
      refreshBootstrap,
      refreshAgentTurn,
      runAgentAction,
      sendUserMessage,
      signOut,
    }),
    [
      mode,
      macroState,
      session,
      user,
      profile,
      workspaceCase,
      organisation,
      participations,
      activeProgramme,
      invoices,
      counterpartyCount,
      authPanel,
      loadError,
      busy,
      agentTurn,
      agentWorkspaceMode,
      agentSource,
      agentError,
      agentLoading,
      centerStream,
      agentConnectivityFallback,
      refreshBootstrap,
      refreshAgentTurn,
      runAgentAction,
      sendUserMessage,
      signOut,
    ],
  );

  return (
    <WorkspaceControllerContext.Provider value={value}>
      {children}
    </WorkspaceControllerContext.Provider>
  );
}

export function useWorkspaceController() {
  const ctx = useContext(WorkspaceControllerContext);
  if (!ctx) {
    throw new Error("useWorkspaceController must be used within WorkspaceControllerProvider");
  }
  return ctx;
}
