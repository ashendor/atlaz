/**
 * Langfuse — server-only tracing for the workspace agent runtime.
 *
 * Why server-side only: secret keys must never ship to the browser; traces include user/workspace context.
 * Used from /api/agent/run and lib/agents/runner.ts to visualize multi-agent runs, tools, and fallbacks.
 */

import Langfuse, { type LangfuseTraceClient } from "langfuse";

let client: Langfuse | null | undefined;

export function isLangfuseEnabled(): boolean {
  return Boolean(
    process.env.LANGFUSE_SECRET_KEY?.trim() && process.env.LANGFUSE_PUBLIC_KEY?.trim(),
  );
}

/** Singleton Langfuse client; returns null if credentials are missing (no-op telemetry). */
export function getLangfuse(): Langfuse | null {
  if (client !== undefined) {
    return client;
  }
  if (!isLangfuseEnabled()) {
    client = null;
    return client;
  }
  client = new Langfuse({
    publicKey: process.env.LANGFUSE_PUBLIC_KEY,
    secretKey: process.env.LANGFUSE_SECRET_KEY,
    baseUrl: process.env.LANGFUSE_HOST?.trim() || "https://cloud.langfuse.com",
    environment: process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.npm_package_version,
    enabled: true,
  });
  return client;
}

/**
 * Start the root trace for POST /api/agent/run — span name `api_agent_run`.
 * Child observations (workspace run, tools, specialist agents) attach under this trace.
 */
export function startApiAgentRunTrace(input: {
  userId?: string | null;
  clientEvent: string;
  userMessage?: string | null;
  hasWorkspaceAction: boolean;
}): LangfuseTraceClient | null {
  const lf = getLangfuse();
  if (!lf) return null;

  return lf.trace({
    name: "api_agent_run",
    userId: input.userId ?? undefined,
    input: {
      clientEvent: input.clientEvent,
      userMessage: input.userMessage ? truncateForObs(input.userMessage, 2000) : null,
      hasWorkspaceAction: input.hasWorkspaceAction,
    },
    metadata: {
      service: "atlaz-workspace-api",
    },
    tags: ["atlaz", "api_agent_run"],
  });
}

export function truncateForObs(s: string, max: number): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max)}…[truncated]`;
}

/** Flush queued Langfuse events (call after each agent API request in serverless). */
export async function flushLangfuse(): Promise<void> {
  const lf = getLangfuse();
  if (!lf) return;
  try {
    await lf.flushAsync();
  } catch {
    /* non-fatal */
  }
}
