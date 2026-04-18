/**
 * ATLAZ single-workspace model — one persistent shell; UI derives from session + org + programmes.
 * Macro stages (not routes): Access → Onboarding → Activation → Programme Launcher → Programme Execution.
 */

import type { WorkspaceEntityType } from "./workspace-entities";

export type { WorkspaceEntityType };

/** Legacy API mode from bootstrap (granular); map to WorkspaceMacroState via resolveWorkspaceMacroState. */
export type WorkspaceMode =
  | "unauthenticated"
  | "authenticating"
  | "authenticated_no_case"
  | "onboarding_in_progress"
  | "onboarding_complete";

/**
 * Workspace macro stages — all are in-shell states, not separate pages.
 * - access: signed out; center explains; right = auth A2UI
 * - onboarding: signed in, org/journey not finished
 * - activation: optional one-shot “you’re active” before launcher (often merged with launcher)
 * - programme_launcher: pick a capability (eInvoicing, …)
 * - programme_execution: a programme is active (e.g. eInvoicing create/list)
 */
export type WorkspaceMacroState =
  | "access"
  | "onboarding"
  | "activation"
  | "programme_launcher"
  | "programme_execution";

export type ProgrammeType =
  | "einvoicing"
  | "invoice_discounting"
  | "payables_finance"
  | "receivables_finance"
  | "network";

export type ParticipationRoleType = "buyer" | "supplier" | "funder";

export type UserProfileRow = {
  id: string;
  auth_user_id: string;
  full_name: string | null;
  company_name: string | null;
  default_organisation_id?: string | null;
  workspace_prefs?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type OrganisationRow = {
  id: string;
  legal_name: string;
  registration_number: string | null;
  country: string;
  created_at: string;
  updated_at: string;
};

export type OrganisationParticipationRow = {
  id: string;
  organisation_id: string;
  role_type: ParticipationRoleType;
  status: "pending" | "active" | "suspended";
  activated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ProgrammeEnrolmentRow = {
  id: string;
  organisation_id: string;
  role_type: ParticipationRoleType;
  programme_type: ProgrammeType;
  status: "draft" | "active" | "paused" | "archived";
  created_at: string;
  updated_at: string;
};

export type WorkspaceOnboardingCaseRow = {
  id: string;
  user_id: string;
  entity_type: WorkspaceEntityType;
  current_stage: string;
  status: "active" | "completed" | "archived";
  progress_percent: number;
  supplier_case_id: string | null;
  created_at: string;
  updated_at: string;
};

export type InvoiceRow = {
  id: string;
  organisation_id: string;
  acting_role: "buyer" | "supplier";
  counterparty_organisation_id: string | null;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  currency: string;
  amount: number;
  tax_amount: number;
  total_amount: number;
  status: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type AuthPanelView = "login" | "signup" | "forgot";

export type EinvoicingActingRole = "supplier" | "buyer";
