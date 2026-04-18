/**
 * Supabase env helpers (legacy).
 *
 * Production code uses `src/lib/supabase/admin.ts` with the service role on the server.
 * Client bundles must not import the service role key.
 */
export type SupabaseEnv = {
  url: string | undefined;
  anonKey: string | undefined;
};

export function readSupabaseEnv(): SupabaseEnv {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}
