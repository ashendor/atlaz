/**
 * Organisations, memberships, participations, programme enrolments — unified workspace data layer.
 * Server-only; uses service role (bypasses RLS). See migration 005_unified_workspace_einvoicing.sql.
 */

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type {
  OrganisationParticipationRow,
  OrganisationRow,
  ParticipationRoleType,
  ProgrammeEnrolmentRow,
  ProgrammeType,
  UserProfileRow,
  WorkspaceEntityType,
} from "@/types/workspace";

export async function ensureDefaultOrganisation(
  authUserId: string,
  profile: UserProfileRow,
): Promise<OrganisationRow> {
  const sb = getSupabaseAdmin();
  if (profile.default_organisation_id) {
    const { data, error } = await sb
      .from("organisations")
      .select("*")
      .eq("id", profile.default_organisation_id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return data as OrganisationRow;
  }

  const legalName = profile.company_name?.trim() || "My organisation";
  const { data: org, error: e1 } = await sb
    .from("organisations")
    .insert({
      legal_name: legalName,
      country: "US",
    })
    .select("*")
    .single();
  if (e1) throw new Error(e1.message);

  const { error: e2 } = await sb.from("organisation_members").insert({
    organisation_id: org.id,
    user_id: authUserId,
    role: "owner",
  });
  if (e2) throw new Error(e2.message);

  const { error: e3 } = await sb
    .from("user_profiles")
    .update({
      default_organisation_id: org.id,
      updated_at: new Date().toISOString(),
    })
    .eq("auth_user_id", authUserId);
  if (e3) throw new Error(e3.message);

  return org as OrganisationRow;
}

/** After workspace onboarding completes, activate participation for the chosen entity role. */
export async function syncParticipationFromCompletedCase(
  _authUserId: string,
  organisationId: string,
  entityType: WorkspaceEntityType,
): Promise<void> {
  const sb = getSupabaseAdmin();
  const now = new Date().toISOString();
  const { data: row } = await sb
    .from("organisation_participations")
    .select("id")
    .eq("organisation_id", organisationId)
    .eq("role_type", entityType)
    .maybeSingle();

  if (row) {
    const { error } = await sb
      .from("organisation_participations")
      .update({
        status: "active",
        activated_at: now,
        updated_at: now,
      })
      .eq("id", (row as { id: string }).id);
    if (error) throw new Error(error.message);
    return;
  }

  const { error } = await sb.from("organisation_participations").insert({
    organisation_id: organisationId,
    role_type: entityType,
    status: "active",
    activated_at: now,
    updated_at: now,
  });
  if (error) throw new Error(error.message);
}

export async function listParticipations(
  organisationId: string,
): Promise<OrganisationParticipationRow[]> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("organisation_participations")
    .select("*")
    .eq("organisation_id", organisationId)
    .order("role_type");
  if (error) throw new Error(error.message);
  return (data as OrganisationParticipationRow[]) ?? [];
}

export async function getActiveProgrammeEnrolment(
  organisationId: string,
): Promise<ProgrammeEnrolmentRow | null> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("programme_enrolments")
    .select("*")
    .eq("organisation_id", organisationId)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as ProgrammeEnrolmentRow) ?? null;
}

/** Pause any active enrolment, then activate (or insert) the requested programme. */
export async function setActiveProgramme(
  organisationId: string,
  roleType: ParticipationRoleType,
  programmeType: ProgrammeType,
): Promise<ProgrammeEnrolmentRow> {
  const sb = getSupabaseAdmin();
  await sb
    .from("programme_enrolments")
    .update({ status: "paused", updated_at: new Date().toISOString() })
    .eq("organisation_id", organisationId)
    .eq("status", "active");

  const { data: existing } = await sb
    .from("programme_enrolments")
    .select("*")
    .eq("organisation_id", organisationId)
    .eq("programme_type", programmeType)
    .maybeSingle();

  if (existing) {
    const { data, error } = await sb
      .from("programme_enrolments")
      .update({
        status: "active",
        role_type: roleType,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as ProgrammeEnrolmentRow;
  }

  const { data, error } = await sb
    .from("programme_enrolments")
    .insert({
      organisation_id: organisationId,
      role_type: roleType,
      programme_type: programmeType,
      status: "active",
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as ProgrammeEnrolmentRow;
}

export async function updateWorkspacePrefs(
  authUserId: string,
  patch: Record<string, unknown>,
): Promise<void> {
  const sb = getSupabaseAdmin();
  const { data: profile, error: e0 } = await sb
    .from("user_profiles")
    .select("workspace_prefs")
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  if (e0) throw new Error(e0.message);
  const merged = {
    ...((profile?.workspace_prefs as Record<string, unknown>) ?? {}),
    ...patch,
  };
  const { error } = await sb
    .from("user_profiles")
    .update({
      workspace_prefs: merged,
      updated_at: new Date().toISOString(),
    })
    .eq("auth_user_id", authUserId);
  if (error) throw new Error(error.message);
}

export async function clearActiveProgramme(organisationId: string): Promise<void> {
  const sb = getSupabaseAdmin();
  const { error } = await sb
    .from("programme_enrolments")
    .update({ status: "paused", updated_at: new Date().toISOString() })
    .eq("organisation_id", organisationId)
    .eq("status", "active");
  if (error) throw new Error(error.message);
}

export async function countCounterparties(organisationId: string): Promise<number> {
  const sb = getSupabaseAdmin();
  const { count, error } = await sb
    .from("counterparties")
    .select("id", { count: "exact", head: true })
    .eq("organisation_id", organisationId)
    .eq("status", "active");
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export type CounterpartyRow = {
  id: string;
  organisation_id: string;
  counterparty_organisation_id: string;
  relationship_type: string;
  status: string;
};

/** Trading partners linked to this organisation (service role). */
export async function listCounterparties(
  organisationId: string,
): Promise<CounterpartyRow[]> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("counterparties")
    .select(
      "id, organisation_id, counterparty_organisation_id, relationship_type, status",
    )
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as CounterpartyRow[]) ?? [];
}
