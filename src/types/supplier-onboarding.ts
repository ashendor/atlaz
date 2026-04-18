import type { SupplierCaseStage } from "@/lib/events/supplier-case-events";

export type { SupplierCaseStage };

export type EntityRow = {
  id: string;
  kind: "buyer" | "supplier";
  legal_name: string;
  country: string;
  lei: string | null;
  tax_id: string | null;
  annual_invoice_volume_usd: number | null;
  active: boolean;
};

export type OnboardingCaseRow = {
  id: string;
  case_number: string;
  stage: SupplierCaseStage;
  supplier_entity_id: string;
  buyer_entity_id: string | null;
  approval_status: "submitted" | "in_review" | "approved" | "rejected" | null;
  approval_notes: string | null;
  activated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DocumentRow = {
  id: string;
  case_id: string;
  doc_type: string;
  storage_path: string;
  file_name: string;
  mime_type: string | null;
  status: "pending" | "verified" | "rejected";
  rejection_reason: string | null;
};

export type ProductEligibilityRow = {
  id: string;
  case_id: string;
  product_code: string;
  status: "eligible" | "not_eligible" | "pending";
  reasons: string[];
  blockers: string[];
  next_actions: string[];
  computed_at: string;
};

/** Hydrated view for the workspace API. */
export type SupplierCaseFull = {
  case: OnboardingCaseRow;
  supplier: EntityRow;
  buyer: EntityRow | null;
  documents: DocumentRow[];
  eligibility: ProductEligibilityRow | null;
  latestApprovalTask: { id: string; status: string } | null;
};
