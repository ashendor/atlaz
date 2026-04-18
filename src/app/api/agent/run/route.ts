import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { getUserFromBearer } from "@/lib/auth/request-user";
import { applyWorkspaceAction } from "@/lib/agents/apply-workspace-action";
import { runWorkspaceAgentTurn } from "@/lib/agents/runner";
import type { AgentRunEvent } from "@/lib/agents/runner";
import { flushLangfuse, startApiAgentRunTrace } from "@/lib/observability/langfuse";
import { loadWorkspaceBootstrapStateForUser } from "@/lib/workspace/load-workspace-bootstrap-state";
import type { AgentTurnResponse } from "@/lib/agents/types";

const DEFAULT_AGENT_TIMEOUT_MS = 45_000;

function resolveAgentTimeoutMs(): number {
  const n = Number(process.env.ATLaz_AGENT_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_AGENT_TIMEOUT_MS;
}

function runAgentWithTimeout(
  ms: number,
  fn: () => Promise<AgentTurnResponse>,
): Promise<AgentTurnResponse> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("agent_timeout")), ms);
    fn()
      .then((v) => {
        clearTimeout(t);
        resolve(v);
      })
      .catch((e) => {
        clearTimeout(t);
        reject(e);
      });
  });
}

/**
 * POST /api/agent/run
 * Optional `action`: server applies workspace mutation first, then runs the agent (agent-first).
 * Optional `includeBootstrap`: return fresh shell state in one round-trip after mutations.
 * Optional `userMessage`: free text from the workspace chat bar (Workspace Agent context).
 *
 * Langfuse: root trace `api_agent_run` (see lib/observability/langfuse.ts). Flushed after each request for serverless.
 * Sentry: API and timeout failures are captured here; agent exceptions are captured in the runner.
 */
export async function POST(request: Request) {
  let body: {
    event?: AgentRunEvent;
    action?: unknown;
    clientEvent?: AgentRunEvent["clientEvent"];
    userMessage?: string;
    includeBootstrap?: boolean;
  } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  const { user } = await getUserFromBearer(request);

  const hasAction =
    body.action !== undefined &&
    body.action !== null &&
    typeof body.action === "object" &&
    Object.keys(body.action as object).length > 0;

  if (user?.id && hasAction) {
    const applied = await applyWorkspaceAction(user.id, body.action);
    if (!applied.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: applied.error,
          source: "deterministic" as const,
        },
        { status: 400 },
      );
    }
  }

  const clientEvent =
    body.event?.clientEvent ?? body.clientEvent ?? "bootstrap";
  const userMessage =
    typeof body.userMessage === "string"
      ? body.userMessage
      : typeof body.event?.userMessage === "string"
        ? body.event.userMessage
        : undefined;

  const event: AgentRunEvent = {
    ...body.event,
    clientEvent,
    action: body.action ?? body.event?.action,
    ...(userMessage !== undefined ? { userMessage } : {}),
  };

  const trace = startApiAgentRunTrace({
    userId: user?.id,
    clientEvent,
    userMessage: userMessage ?? null,
    hasWorkspaceAction: hasAction,
  });

  try {
    const turn = await runAgentWithTimeout(resolveAgentTimeoutMs(), () =>
      runWorkspaceAgentTurn({
        authUserId: user?.id ?? null,
        email: user?.email ?? null,
        event,
        langfuseTrace: trace,
      }),
    );

    let bootstrap:
      | Awaited<ReturnType<typeof loadWorkspaceBootstrapStateForUser>>
      | undefined;
    if (body.includeBootstrap && user?.id) {
      bootstrap = await loadWorkspaceBootstrapStateForUser(user.id);
    }

    trace?.update({
      output: {
        source: turn.source,
        workspaceMode: turn.workspaceMode,
        specialist: turn.meta?.specialist,
      },
      metadata: {
        fallbackReason: turn.meta?.fallbackReason ?? null,
        rightPanelAttention: turn.meta?.rightPanelAttention ?? false,
      },
    });

    return NextResponse.json({
      ok: true,
      source: turn.source,
      workspaceMode: turn.workspaceMode,
      commentary: turn.commentary,
      centerMessage: turn.centerMessage,
      centerContextSummary: turn.centerContextSummary ?? null,
      a2ui: turn.a2ui ?? [],
      topBar: turn.topBar ?? null,
      roleContextHint: turn.roleContextHint ?? null,
      nextAction: turn.nextAction ?? null,
      meta: turn.meta ?? {},
      ...(bootstrap
        ? {
            bootstrap: {
              ...bootstrap,
              user: { id: user!.id, email: user!.email ?? null },
            },
          }
        : {}),
    });
  } catch (e) {
    if (e instanceof Error && e.message === "agent_timeout") {
      trace?.event({
        name: "agent_runtime_timeout",
        metadata: {
          isFallback: true,
          notAgentSuccess: true,
          timeoutMs: resolveAgentTimeoutMs(),
        },
      });
      Sentry.captureMessage("agent_runtime_timeout", {
        level: "warning",
        tags: { atlaz_domain: "api_agent_run" },
        extra: { clientEvent, userId: user?.id },
      });
      return NextResponse.json(
        {
          ok: false,
          error: "agent_timeout",
          code: "TIMEOUT",
        },
        { status: 503 },
      );
    }

    Sentry.captureException(e, {
      tags: { atlaz_domain: "api_agent_run" },
      extra: { clientEvent, userId: user?.id },
    });
    trace?.update({
      metadata: {
        apiError: true,
        message: e instanceof Error ? e.message : String(e),
      },
    });

    const msg = e instanceof Error ? e.message : "agent_run_failed";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  } finally {
    await flushLangfuse();
  }
}
