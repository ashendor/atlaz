import { NextResponse } from "next/server";
import { getUserFromBearer } from "@/lib/auth/request-user";
import { getUserProfile } from "@/lib/db/workspace";
import { ensureDefaultOrganisation, setActiveProgramme } from "@/lib/db/organisations";
import type { ParticipationRoleType, ProgrammeType } from "@/types/workspace";

/**
 * POST /api/workspace/programmes/activate
 * Body: { programmeType, roleType } — sets the active programme focus for the default organisation.
 */
export async function POST(request: Request) {
  const { user, error } = await getUserFromBearer(request);
  if (error === "missing_token" || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    programmeType?: ProgrammeType;
    roleType?: ParticipationRoleType;
  };

  const programmeType = body.programmeType;
  const roleType = body.roleType ?? "supplier";

  if (
    !programmeType ||
    !["einvoicing", "invoice_discounting", "payables_finance", "receivables_finance", "network"].includes(
      programmeType,
    )
  ) {
    return NextResponse.json({ error: "invalid_programme" }, { status: 400 });
  }

  try {
    const profile = await getUserProfile(user.id);
    if (!profile) {
      return NextResponse.json({ error: "no_profile" }, { status: 400 });
    }
    const org = await ensureDefaultOrganisation(user.id, profile);
    const enrolment = await setActiveProgramme(org.id, roleType, programmeType);
    return NextResponse.json({ ok: true, enrolment });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "activate_failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
