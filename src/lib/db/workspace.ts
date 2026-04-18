import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type {
  UserProfileRow,
  WorkspaceEntityType,
  WorkspaceOnboardingCaseRow,
} from "@/types/workspace";

export async function ensureUserProfile(
  authUserId: string,
  patch?: { full_name?: string | null; company_name?: string | null },
): Promise<UserProfileRow> {
  const sb = getSupabaseAdmin();
  const { data: existing, error: e0 } = await sb
    .from("user_profiles")
    .select("*")
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  if (e0) throw new Error(e0.message);

  if (existing) {
    if (!patch) return existing as UserProfileRow;
    const { data: updated, error: e1 } = await sb
      .from("user_profiles")
      .update({
        ...patch,
        updated_at: new Date().toISOString(),
      })
      .eq("auth_user_id", authUserId)
      .select("*")
      .single();
    if (e1) throw new Error(e1.message);
    return updated as UserProfileRow;
  }

  const { data: created, error: e2 } = await sb
    .from("user_profiles")
    .insert({
      auth_user_id: authUserId,
      full_name: patch?.full_name ?? null,
      company_name: patch?.company_name ?? null,
    })
    .select("*")
    .single();
  if (e2) throw new Error(e2.message);
  return created as UserProfileRow;
}

export async function getUserProfile(
  authUserId: string,
): Promise<UserProfileRow | null> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("user_profiles")
    .select("*")
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as UserProfileRow) ?? null;
}

/** Active workspace case (in-progress journey). */
export async function getActiveWorkspaceCase(
  authUserId: string,
): Promise<WorkspaceOnboardingCaseRow | null> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("workspace_onboarding_cases")
    .select("*")
    .eq("user_id", authUserId)
    .eq("status", "active")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as WorkspaceOnboardingCaseRow) ?? null;
}

/** Latest case for bootstrap (includes completed) — single-workspace context. */
export async function getLatestWorkspaceCase(
  authUserId: string,
): Promise<WorkspaceOnboardingCaseRow | null> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("workspace_onboarding_cases")
    .select("*")
    .eq("user_id", authUserId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as WorkspaceOnboardingCaseRow) ?? null;
}

export async function insertWorkspaceCase(
  authUserId: string,
  entityType: WorkspaceEntityType,
  supplierCaseId: string | null,
): Promise<WorkspaceOnboardingCaseRow> {
  const sb = getSupabaseAdmin();
  const stage =
    entityType === "supplier" && supplierCaseId ? "profile" : "entry";
  const progress =
    entityType === "supplier" && supplierCaseId ? 5 : 0;

  const { data, error } = await sb
    .from("workspace_onboarding_cases")
    .insert({
      user_id: authUserId,
      entity_type: entityType,
      current_stage: stage,
      status: "active",
      progress_percent: progress,
      supplier_case_id: supplierCaseId,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as WorkspaceOnboardingCaseRow;
}

export async function updateWorkspaceCase(
  caseId: string,
  patch: Partial<
    Pick<
      WorkspaceOnboardingCaseRow,
      "current_stage" | "status" | "progress_percent" | "supplier_case_id"
    >
  >,
): Promise<void> {
  const sb = getSupabaseAdmin();
  const { error } = await sb
    .from("workspace_onboarding_cases")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", caseId);
  if (error) throw new Error(error.message);
}

/**
 * When invoice-discounting onboarding reaches `onboarding_cases.stage = active`, the workspace
 * journey is done — mark `workspace_onboarding_cases` completed so the shell routes to programme launcher.
 */
export async function completeWorkspaceCaseForSupplierCaseId(
  supplierCaseId: string,
): Promise<void> {
  const sb = getSupabaseAdmin();
  const { data: rows, error: e0 } = await sb
    .from("workspace_onboarding_cases")
    .select("id")
    .eq("supplier_case_id", supplierCaseId)
    .eq("status", "active")
    .limit(1);
  if (e0) throw new Error(e0.message);
  const id = rows?.[0]?.id as string | undefined;
  if (!id) return;
  await updateWorkspaceCase(id, {
    status: "completed",
    progress_percent: 100,
    current_stage: "active",
  });
}

/**
 * Returning users: supplier case may already be `active` while workspace row was never completed.
 * Call during bootstrap to align DB and unlock programme launcher.
 */
export async function syncWorkspaceCaseIfSupplierProgrammeActive(
  authUserId: string,
): Promise<WorkspaceOnboardingCaseRow | null> {
  const sb = getSupabaseAdmin();
  const latest = await getLatestWorkspaceCase(authUserId);
  if (!latest || latest.entity_type !== "supplier" || !latest.supplier_case_id) {
    return latest;
  }
  if (latest.status === "completed") return latest;

  const { data: oc, error: e1 } = await sb
    .from("onboarding_cases")
    .select("stage")
    .eq("id", latest.supplier_case_id)
    .maybeSingle();
  if (e1) throw new Error(e1.message);
  if (!oc || (oc as { stage: string }).stage !== "active") return latest;

  await updateWorkspaceCase(latest.id, {
    status: "completed",
    progress_percent: 100,
    current_stage: "active",
  });

  const { data: updated, error: e2 } = await sb
    .from("workspace_onboarding_cases")
    .select("*")
    .eq("id", latest.id)
    .single();
  if (e2) throw new Error(e2.message);
  return updated as WorkspaceOnboardingCaseRow;
}
