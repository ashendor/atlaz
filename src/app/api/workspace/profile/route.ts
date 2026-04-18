import { NextResponse } from "next/server";
import { getUserFromBearer } from "@/lib/auth/request-user";
import { ensureUserProfile } from "@/lib/db/workspace";

/** PATCH /api/workspace/profile — update full_name / company_name */
export async function PATCH(request: Request) {
  const { user, error } = await getUserFromBearer(request);
  if (error || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as {
    full_name?: string;
    company_name?: string;
  };
  try {
    const profile = await ensureUserProfile(user.id, {
      full_name: body.full_name ?? null,
      company_name: body.company_name ?? null,
    });
    return NextResponse.json({ profile });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "update_failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
