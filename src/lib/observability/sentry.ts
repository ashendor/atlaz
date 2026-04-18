/**
 * Shared Sentry helpers for server-side agent code.
 *
 * The main Next.js SDK is initialized in sentry.server.config.ts / sentry.client.config.ts.
 * Use this module to tag agent failures consistently without importing UI code.
 */

import * as Sentry from "@sentry/nextjs";

export function captureAgentException(
  error: unknown,
  extra?: Record<string, string | number | boolean | undefined>,
): void {
  if (!process.env.SENTRY_DSN && !process.env.NEXT_PUBLIC_SENTRY_DSN) {
    return;
  }
  Sentry.captureException(error, {
    tags: { atlaz_domain: "workspace_agent" },
    extra,
  });
}

export function captureAgentMessage(
  message: string,
  level: "warning" | "error" | "info",
  extra?: Record<string, unknown>,
): void {
  if (!process.env.SENTRY_DSN && !process.env.NEXT_PUBLIC_SENTRY_DSN) {
    return;
  }
  Sentry.captureMessage(message, { level, extra });
}
