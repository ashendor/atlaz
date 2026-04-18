import { NextResponse } from "next/server";
import { getUserFromBearer } from "@/lib/auth/request-user";
import { getUserProfile } from "@/lib/db/workspace";
import { clearActiveProgramme, ensureDefaultOrganisation } from "@/lib/db/organisations";

/** POST — pause active programme so the shell returns to programme launcher. */
export async function POST(request: Request) {
  const { user, error } = await getUserFromBearer(request);
  if (error === "missing_token" || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const profile = await getUserProfile(user.id);
    if (!profile) return NextResponse.json({ error: "no_profile" }, { status: 400 });
    const org = await ensureDefaultOrganisation(user.id, profile);
    await clearActiveProgramme(org.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "clear_failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
