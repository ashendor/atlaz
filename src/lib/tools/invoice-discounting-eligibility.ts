import type { DocumentRow, EntityRow } from "@/types/supplier-onboarding";
import {
  ALLOWED_SUPPLIER_COUNTRIES,
  MIN_ANNUAL_INVOICE_VOLUME_USD,
  PRODUCT_CODE_INVOICE_DISCOUNTING,
  REQUIRED_SUPPLIER_DOC_TYPES,
} from "@/lib/constants/supplier-onboarding";

export type EligibilityResult = {
  productCode: typeof PRODUCT_CODE_INVOICE_DISCOUNTING;
  status: "eligible" | "not_eligible";
  reasons: string[];
  blockers: string[];
  next_actions: string[];
};

/**
 * First-pass invoice discounting rules — deterministic, no ML.
 * Replace thresholds and lists with policy engine / external scoring when ready.
 */
export function computeInvoiceDiscountingEligibility(input: {
  supplier: EntityRow;
  buyerLinked: boolean;
  buyerRelationshipActive: boolean;
  documents: DocumentRow[];
}): EligibilityResult {
  const reasons: string[] = [];
  const blockers: string[] = [];
  const next_actions: string[] = [];

  const mandatoryVerified = REQUIRED_SUPPLIER_DOC_TYPES.every((dt) =>
    input.documents.some((d) => d.doc_type === dt && d.status === "verified"),
  );

  if (!input.buyerLinked || !input.buyerRelationshipActive) {
    blockers.push("Link an active buyer before we can assess eligibility.");
    next_actions.push("Choose a buyer and save the relationship.");
  } else {
    reasons.push("Supplier is linked to an active buyer.");
  }

  if (!mandatoryVerified) {
    blockers.push("All required documents must be verified.");
    next_actions.push("Upload and verify incorporation and financial statements.");
  } else {
    reasons.push("Required documents are verified.");
  }

  const country = input.supplier.country?.toUpperCase() ?? "";
  if (!ALLOWED_SUPPLIER_COUNTRIES.has(country)) {
    blockers.push(`Country ${country || "(unknown)"} is not on the allowed list for this program.`);
    next_actions.push("Contact support if your jurisdiction should be enabled.");
  } else {
    reasons.push("Supplier country is within the supported corridor.");
  }

  const vol = input.supplier.annual_invoice_volume_usd;
  if (vol == null || vol < MIN_ANNUAL_INVOICE_VOLUME_USD) {
    blockers.push(
      `Annual invoice volume must be at least $${MIN_ANNUAL_INVOICE_VOLUME_USD.toLocaleString("en-US")} USD.`,
    );
    next_actions.push("Update your company profile with accurate annual volume.");
  } else {
    reasons.push("Annual invoice volume meets the minimum threshold.");
  }

  const status: EligibilityResult["status"] =
    blockers.length === 0 ? "eligible" : "not_eligible";

  if (status === "eligible") {
    next_actions.push("Review the summary and submit for approval.");
  }

  return {
    productCode: PRODUCT_CODE_INVOICE_DISCOUNTING,
    status,
    reasons,
    blockers,
    next_actions,
  };
}
