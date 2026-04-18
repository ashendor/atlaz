import type { SupplierCaseStage } from "@/lib/events/supplier-case-events";

const ORDER: SupplierCaseStage[] = [
  "profile",
  "documents",
  "buyer_link",
  "eligibility",
  "review_submit",
  "approval_pending",
  "active",
  "rejected",
];

const LABELS: Record<SupplierCaseStage, string> = {
  profile: "Company details",
  documents: "Documents",
  buyer_link: "Buyer link",
  eligibility: "Eligibility",
  review_submit: "Review",
  approval_pending: "Approval",
  active: "Active",
  rejected: "Closed",
};

export function supplierStageMeta(stage: SupplierCaseStage) {
  const idx = Math.max(0, ORDER.indexOf(stage));
  return {
    step: idx + 1,
    total: ORDER.length,
    title: LABELS[stage] ?? stage,
  };
}
