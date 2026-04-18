import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  /* config options here */
};

export default withSentryConfig(nextConfig, {
  /** Avoid noisy logs during local dev; enable source maps upload via CI when org/project are set. */
  silent: true,
  widenClientFileUpload: true,
});
