"use client";

/**
 * Workspace shell — center commentary stream and chat input are driven only by POST /api/agent/run.
 * Right rail renders A2UI from the same turn (no client-side journey simulation).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { AmbientBackground } from "@/components/shell/ambient-background";
import { WorkspaceHeader } from "@/components/workspace/workspace-header";
import { WorkspaceSidebar } from "@/components/workspace/workspace-sidebar";
import { DynamicUIRenderer } from "@/components/a2ui/dynamic-ui-renderer";
import { useWorkspaceController } from "@/components/workspace/workspace-controller";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { buildVerifyPendingBlocks } from "@/lib/a2ui/workspace-a2ui";
import type { A2UIUserAction } from "@/lib/onboarding/a2ui-actions";
import { SupplierWorkspaceView } from "@/components/supplier/supplier-workspace-view";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AgentId, CenterStreamEntry } from "@/lib/agents/types";
import {
  turnSourceDebugLabel,
  workspaceModeDisplayLabel,
} from "@/lib/agents/persona-labels";
import {
  AgentCommentaryMessageRow,
  AgentTypingRow,
} from "@/components/workspace/agent-commentary-message";

const ease = [0.16, 1, 0.3, 1] as const;

function UserMessageRow({ content, index }: { content: string; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease, delay: Math.min(index * 0.045, 0.35) }}
      className="flex justify-end"
    >
      <div className="max-w-[min(100%,28rem)] rounded-2xl border border-border/40 bg-muted/40 px-4 py-3 text-[0.9375rem] leading-relaxed text-foreground shadow-sm">
        {content}
      </div>
    </motion.div>
  );
}

function AgentCenterPanel({
  showDebug,
}: {
  showDebug: boolean;
}) {
  const {
    centerStream,
    agentLoading,
    agentError,
    refreshAgentTurn,
    sendUserMessage,
    agentTurn,
  } = useWorkspaceController();

  const typingAgent = useMemo<AgentId>(() => {
    const lastAgent = [...centerStream]
      .reverse()
      .find((e): e is Extract<CenterStreamEntry, { kind: "agent" }> => e.kind === "agent");
    if (lastAgent) return lastAgent.message.agent;
    return agentTurn?.meta?.specialist ?? "workspace";
  }, [centerStream, agentTurn?.meta?.specialist]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [centerStream, agentLoading]);

  const onSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const t = draft.trim();
      if (!t || agentLoading) return;
      setDraft("");
      void sendUserMessage(t);
    },
    [draft, agentLoading, sendUserMessage],
  );

  const empty = centerStream.length === 0;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-8"
      >
        <div className="mx-auto flex max-w-2xl flex-col gap-6 pb-2">
          {empty && agentLoading ? <AgentTypingRow agent={typingAgent} /> : null}
          {!empty
            ? centerStream.map((entry, streamIndex) =>
                entry.kind === "user" ? (
                  <UserMessageRow
                    key={`u-${entry.id}`}
                    content={entry.content}
                    index={streamIndex}
                  />
                ) : (
                  <AgentCommentaryMessageRow
                    key={`a-${entry.message.id}`}
                    message={entry.message}
                    index={streamIndex}
                    showDebug={showDebug}
                  />
                ),
              )
            : null}
          {!empty && agentLoading ? <AgentTypingRow agent={typingAgent} /> : null}
        </div>
      </div>

      {agentError ? (
        <div className="shrink-0 border-t border-border/50 bg-rose-500/[0.06] px-4 py-2 md:px-8">
          <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-rose-400">{agentError}</p>
            <button
              type="button"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
              onClick={() => void refreshAgentTurn({ clientEvent: "bootstrap" })}
            >
              Retry
            </button>
          </div>
        </div>
      ) : null}

      <form
        onSubmit={onSubmit}
        className="shrink-0 border-t border-border/60 bg-muted/15 px-4 py-3 md:px-8"
      >
        <div className="mx-auto flex max-w-2xl items-end gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Start onboarding, create an invoice, show programmes…"
            className="min-h-11 rounded-2xl border-border/40 bg-background/45 shadow-[0_0_24px_-12px_color-mix(in_oklab,var(--primary)_18%,transparent)] focus-visible:ring-primary/28"
            disabled={agentLoading}
            autoComplete="off"
            aria-label="Message the workspace agent"
          />
          <Button
            type="submit"
            variant="default"
            size="icon"
            className="size-11 shrink-0 rounded-2xl"
            disabled={agentLoading || !draft.trim()}
            aria-label="Send message"
          >
            <ArrowUp className="size-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}

export function UnifiedWorkspaceApp() {
  const {
    mode,
    macroState,
    session,
    user,
    profile,
    workspaceCase,
    activeProgramme,
    authPanel,
    setAuthPanel,
    refreshBootstrap,
    runAgentAction,
    signOut,
    busy,
    loadError,
    agentTurn,
    agentLoading,
    agentSource,
    agentWorkspaceMode,
  } = useWorkspaceController();

  const [localError, setLocalError] = useState<string | null>(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);

  const showDebug =
    typeof process !== "undefined" && process.env.NODE_ENV === "development";

  const actionPromptActive = useMemo(
    () => agentTurn?.commentary?.some((m) => m.type === "action_prompt") ?? false,
    [agentTurn?.commentary],
  );

  const rightBlocks = useMemo(() => {
    if (pendingVerifyEmail) {
      return buildVerifyPendingBlocks(pendingVerifyEmail);
    }
    if (agentTurn?.a2ui && agentTurn.a2ui.length > 0) {
      return agentTurn.a2ui;
    }
    return [];
  }, [agentTurn?.a2ui, pendingVerifyEmail]);

  const showAside = Boolean(pendingVerifyEmail || rightBlocks.length > 0);

  const headerControl = useMemo(
    () => ({
      entityName:
        agentTurn?.topBar?.entityName ??
        (activeProgramme?.programme_type === "einvoicing"
          ? "eInvoicing"
          : workspaceCase?.entity_type === "supplier"
            ? "Supplier programme"
            : workspaceCase?.entity_type === "buyer"
              ? "Buyer programme"
              : workspaceCase?.entity_type === "funder"
                ? "Funder programme"
                : ""),
      entityType: workspaceCase?.entity_type ?? "",
      programType:
        agentTurn?.topBar?.programType ??
        (activeProgramme?.programme_type === "einvoicing"
          ? "eInvoicing"
          : ""),
      onboardingStage:
        agentTurn?.topBar?.onboardingStage ?? workspaceCase?.current_stage?.trim() ?? "",
      riskRating: "",
      progressPercent:
        agentTurn?.topBar?.progressPercent ?? workspaceCase?.progress_percent ?? 0,
    }),
    [workspaceCase, activeProgramme, agentTurn?.topBar],
  );

  const handleA2UI = useCallback(
    async (action: A2UIUserAction) => {
      setLocalError(null);
      const sb = getSupabaseBrowserClient();

      if (action.type === "workspace_auth_nav") {
        setAuthPanel(action.target);
        return;
      }

      if (action.type === "workspace_auth_submit") {
        if (action.variant === "login") {
          const email = action.values.email ?? "";
          const password = action.values.password ?? "";
          const { error: e } = await sb.auth.signInWithPassword({ email, password });
          if (e) {
            setLocalError(e.message);
            return;
          }
          await refreshBootstrap();
          return;
        }
        if (action.variant === "signup") {
          const email = action.values.email ?? "";
          const password = action.values.password ?? "";
          const full_name = action.values.full_name ?? "";
          const company_name = action.values.company_name ?? "";
          const { data, error: e } = await sb.auth.signUp({ email, password });
          if (e) {
            setLocalError(e.message);
            return;
          }
          if (data.session?.access_token) {
            await fetch("/api/workspace/profile", {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${data.session.access_token}`,
              },
              body: JSON.stringify({ full_name, company_name }),
            });
            await refreshBootstrap();
          } else {
            setPendingVerifyEmail(email);
          }
          return;
        }
        if (action.variant === "forgot") {
          const email = action.values.email ?? "";
          const { error: e } = await sb.auth.resetPasswordForEmail(email, {
            redirectTo: `${typeof window !== "undefined" ? window.location.origin : ""}/workspace`,
          });
          if (e) {
            setLocalError(e.message);
            return;
          }
          setLocalError(null);
          setAuthPanel("login");
          return;
        }
      }

      if (
        action.type === "select_entity" ||
        action.type === "product_select" ||
        action.type === "form_submit"
      ) {
        const r = await runAgentAction(action);
        if (!r.ok) {
          setLocalError(r.error ?? "Action failed");
        }
        return;
      }
    },
    [refreshBootstrap, runAgentAction, setAuthPanel],
  );

  if (
    mode === "onboarding_in_progress" &&
    workspaceCase?.entity_type === "supplier" &&
    workspaceCase.supplier_case_id
  ) {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <SupplierWorkspaceView caseId={workspaceCase.supplier_case_id} />
      </div>
    );
  }

  const rightAttention = Boolean(
    agentTurn?.meta?.rightPanelAttention || actionPromptActive,
  );

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      <AmbientBackground variant="workspace" />
      <WorkspaceHeader
        control={headerControl}
        account={
          session
            ? {
                variant: "signedIn",
                email: user?.email ?? null,
                displayName: profile?.full_name ?? null,
                avatarUrl:
                  (user?.user_metadata?.avatar_url as string | undefined) ??
                  null,
                onSignOut: signOut,
              }
            : {
                variant: "guest",
                onSignIn: () => setAuthPanel("login"),
                onSignUp: () => setAuthPanel("signup"),
                onForgotPassword: () => setAuthPanel("forgot"),
              }
        }
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <WorkspaceSidebar />
        <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
          <motion.div
            className={cn(
              "relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
              showAside && "lg:max-w-[min(720px,56%)]",
            )}
            layout
          >
            <div className="pointer-events-none absolute inset-0 bg-primary/[0.03]" />
            {agentWorkspaceMode ? (
              <div className="shrink-0 border-b border-border/35 px-4 py-2 md:px-8">
                <span className="type-label text-muted-foreground">
                  {workspaceModeDisplayLabel(agentWorkspaceMode)}
                </span>
                {showDebug && agentSource ? (
                  <span className="type-label ml-3 text-muted-foreground/70">
                    {turnSourceDebugLabel(agentSource)}
                    {agentTurn?.meta?.fallbackReason
                      ? ` · ${agentTurn.meta.fallbackReason}`
                      : ""}
                  </span>
                ) : null}
              </div>
            ) : null}
            {(localError || loadError) && (
              <div className="shrink-0 border-b border-border/40 px-4 py-2 text-sm text-rose-400 md:px-8">
                {localError ?? loadError}
              </div>
            )}
            <AgentCenterPanel showDebug={showDebug} />
          </motion.div>

          <AnimatePresence mode="popLayout">
            {showAside ? (
              <motion.aside
                key="a2ui-rail"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.42, ease }}
                className={cn(
                  "relative flex min-h-0 w-full flex-col border-l border-border/60 bg-muted/15 transition-[box-shadow,background-color] duration-500 lg:max-w-[min(440px,44vw)] lg:flex-[0_0_min(400px,42vw)]",
                  rightAttention &&
                    "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_22%,transparent),0_0_48px_-18px_color-mix(in_oklab,var(--primary)_32%,transparent)] ring-1 ring-primary/20",
                )}
              >
                <div className="hairline-top absolute top-0 right-0 left-0 opacity-40" />
                <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
                  {agentLoading && rightBlocks.length === 0 && !pendingVerifyEmail ? (
                    <div className="space-y-3 pb-8">
                      <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                      <div className="h-24 animate-pulse rounded-lg bg-muted/80" />
                      <div className="h-32 animate-pulse rounded-lg bg-muted/60" />
                    </div>
                  ) : (
                    <DynamicUIRenderer
                      payload={rightBlocks}
                      surface="workspace"
                      onAction={handleA2UI}
                      className="pb-8"
                    />
                  )}
                </div>
              </motion.aside>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
