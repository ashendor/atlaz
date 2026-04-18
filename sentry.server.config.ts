/**
 * Sentry — Node.js runtime (Route Handlers, Server Components, agent runner).
 * DSN is never exposed to the client; use SENTRY_DSN in .env.local.
 */
import * as Sentry from "@sentry/nextjs";

const dsn = process.env.SENTRY_DSN?.trim();

Sentry.init({
  dsn: dsn || undefined,
  enabled: Boolean(dsn),
  environment: process.env.NODE_ENV,
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.15 : 1,
});
