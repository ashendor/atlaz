import { NextResponse } from "next/server";
import { getUserFromBearer } from "@/lib/auth/request-user";
import { loadWorkspaceBootstrapStateForUser } from "@/lib/workspace/load-workspace-bootstrap-state";
import type { WorkspaceMode } from "@/types/workspace";

/**
 * GET /api/workspace/bootstrap
 * Single source of truth for the persistent workspace shell: auth, org, participations,
 * onboarding case, active programme, eInvoicing invoices (summary).
 */
export async function GET(request: Request) {
  const { user, error } = await getUserFromBearer(request);
  if (error === "missing_token" || !user) {
    return NextResponse.json({
      mode: "unauthenticated" as WorkspaceMode,
      profile: null,
      workspaceCase: null,
      organisation: null,
      participations: [],
      activeProgramme: null,
      macroState: "access",
      invoices: [],
      counterpartyCount: 0,
    });
  }

  try {
    const data = await loadWorkspaceBootstrapStateForUser(user.id);
    return NextResponse.json({
      ...data,
      user: { id: user.id, email: user.email },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "bootstrap_failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
