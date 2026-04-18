import { NextResponse } from "next/server";
import { getUserFromBearer } from "@/lib/auth/request-user";
import { ensureUserProfile, getActiveWorkspaceCase } from "@/lib/db/workspace";
import {
  clearActiveProgramme,
  ensureDefaultOrganisation,
} from "@/lib/db/organisations";
import { createOnboardingCaseForUser } from "@/lib/workspace/create-onboarding-case";
import type { WorkspaceEntityType } from "@/types/workspace";

/**
 * POST /api/workspace/cases
 * Body: { entityType: "supplier" | "buyer" | "funder" }
 * Creates workspace + (for supplier) real supplier onboarding case.
 */
export async function POST(request: Request) {
  const { user, error } = await getUserFromBearer(request);
  if (error || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { entityType?: WorkspaceEntityType };
  const entityType = body.entityType;
  if (!entityType || !["supplier", "buyer", "funder"].includes(entityType)) {
    return NextResponse.json({ error: "Invalid entityType" }, { status: 400 });
  }

  try {
    const profile = await ensureUserProfile(user.id);
    const org = await ensureDefaultOrganisation(user.id, profile);
    await clearActiveProgramme(org.id);

    const existing = await getActiveWorkspaceCase(user.id);
    if (existing) {
      return NextResponse.json(
        {
          error: "active_case_exists",
          workspaceCase: existing,
        },
        { status: 409 },
      );
    }

    const result = await createOnboardingCaseForUser(user.id, entityType);
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "create_failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
