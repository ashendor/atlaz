import { NextResponse } from "next/server";
import { getUserFromBearer } from "@/lib/auth/request-user";
import { updateWorkspacePrefs } from "@/lib/db/organisations";

/** PATCH /api/workspace/prefs — merge workspace_prefs (e.g. einvoicing_acting_role). */
export async function PATCH(request: Request) {
  const { user, error } = await getUserFromBearer(request);
  if (error === "missing_token" || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as Record<string, unknown>;
  try {
    await updateWorkspacePrefs(user.id, body);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "prefs_failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
