import { createClient } from "@supabase/supabase-js";

/**
 * Resolve the Supabase user from `Authorization: Bearer <access_token>` (App Router handlers).
 */
export async function getUserFromBearer(request: Request) {
  const header = request.headers.get("authorization");
  const token = header?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return { user: null as null, error: "missing_token" as const };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    return { user: null as null, error: "server_misconfigured" as const };
  }

  const supabase = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return { user: null as null, error: "invalid_token" as const };
  }
  return { user: data.user, error: null as null };
}
