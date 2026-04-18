import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client with the service role key.
 * Use only in Route Handlers, Server Actions, and `lib/tools/*` — never import into client components.
 *
 * MCP: tool implementations that wrap these DB calls can later be exposed to an MCP server
 * by re-exporting the same functions with thin adapters (see `lib/tools/supplier-onboarding/*`).
 */
let _admin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (_admin) return _admin;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY — set them in .env.local",
    );
  }
  _admin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _admin;
}

/** Storage bucket for onboarding documents (create in Supabase Dashboard if missing). */
export const ONBOARDING_DOCUMENTS_BUCKET = "onboarding-documents";
