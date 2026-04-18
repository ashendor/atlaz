/**
 * Resolves which hat the org is wearing for eInvoicing (buyer vs supplier).
 * Preference lives in user_profiles.workspace_prefs.einvoicing_acting_role when set.
 */

import type {
  OrganisationParticipationRow,
  UserProfileRow,
} from "@/types/workspace";

export function resolveEinvoicingActingRole(
  profile: UserProfileRow | null,
  participations: OrganisationParticipationRow[],
): "supplier" | "buyer" {
  const raw = profile?.workspace_prefs?.einvoicing_acting_role;
  if (raw === "buyer" || raw === "supplier") return raw;

  const activeSupplier = participations.some(
    (p) => p.role_type === "supplier" && p.status === "active",
  );
  const activeBuyer = participations.some(
    (p) => p.role_type === "buyer" && p.status === "active",
  );
  if (activeSupplier && !activeBuyer) return "supplier";
  if (activeBuyer && !activeSupplier) return "buyer";
  if (activeSupplier) return "supplier";
  return "buyer";
}

export function canSwitchEinvoicingRole(
  participations: OrganisationParticipationRow[],
): boolean {
  const s = participations.some(
    (p) => p.role_type === "supplier" && p.status === "active",
  );
  const b = participations.some(
    (p) => p.role_type === "buyer" && p.status === "active",
  );
  return s && b;
}
