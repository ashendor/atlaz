import { z } from "zod";

/**
 * Typed AG-UI / domain events persisted in `agent_events` and streamed to the workspace.
 * These map to user-visible narration (center panel) — no raw correlation IDs in payloads.
 */
export const supplierCaseStageSchema = z.enum([
  "profile",
  "documents",
  "buyer_link",
  "eligibility",
  "review_submit",
  "approval_pending",
  "active",
  "rejected",
]);

export type SupplierCaseStage = z.infer<typeof supplierCaseStageSchema>;

export const supplierAgentEventTypeSchema = z.enum([
  "case_started",
  "supplier_profile_requested",
  "supplier_profile_saved",
  "document_uploaded",
  "document_verification_started",
  "document_verified",
  "document_rejected",
  "buyer_link_requested",
  "buyer_linked",
  "eligibility_check_started",
  "eligibility_computed",
  "approval_submitted",
  "approval_completed",
  "case_activated",
  /** Persisted chat turn (center stream — server is source of truth). */
  "user_message",
  "copilot_message",
]);

export type SupplierAgentEventType = z.infer<typeof supplierAgentEventTypeSchema>;

export type SupplierAgentEventPayload = {
  case_started: { caseNumber: string };
  supplier_profile_requested: Record<string, never>;
  supplier_profile_saved: { supplierName: string };
  document_uploaded: { documentId: string; docType: string; fileName: string };
  document_verification_started: { documentId: string };
  document_verified: { documentId: string };
  document_rejected: { documentId: string; reason: string };
  buyer_link_requested: Record<string, never>;
  buyer_linked: { buyerName: string };
  eligibility_check_started: Record<string, never>;
  eligibility_computed: { status: "eligible" | "not_eligible" };
  approval_submitted: Record<string, never>;
  approval_completed: { decision: "approved" | "rejected" };
  case_activated: { supplierName: string };
  user_message: { text: string };
  copilot_message: { text: string };
};

/**
 * AG-UI streaming entrypoint: server emits these after persisting to `agent_events`.
 * Client reducer consumes the same shape via SSE (see `app/api/supplier/cases/[caseId]/stream/route.ts`).
 */
export function parseAgentEventPayload<T extends SupplierAgentEventType>(
  type: T,
  raw: unknown,
): SupplierAgentEventPayload[T] {
  const p = raw as Record<string, unknown>;
  switch (type) {
    case "case_started":
      return { caseNumber: String(p.caseNumber ?? "") } as SupplierAgentEventPayload[T];
    case "supplier_profile_saved":
      return { supplierName: String(p.supplierName ?? "") } as SupplierAgentEventPayload[T];
    case "document_uploaded":
      return {
        documentId: String(p.documentId ?? ""),
        docType: String(p.docType ?? ""),
        fileName: String(p.fileName ?? ""),
      } as SupplierAgentEventPayload[T];
    case "document_verification_started":
    case "document_verified":
      return { documentId: String(p.documentId ?? "") } as SupplierAgentEventPayload[T];
    case "document_rejected":
      return {
        documentId: String(p.documentId ?? ""),
        reason: String(p.reason ?? ""),
      } as SupplierAgentEventPayload[T];
    case "buyer_linked":
      return { buyerName: String(p.buyerName ?? "") } as SupplierAgentEventPayload[T];
    case "eligibility_computed":
      return {
        status: (p.status === "not_eligible" ? "not_eligible" : "eligible") as
          | "eligible"
          | "not_eligible",
      } as SupplierAgentEventPayload[T];
    case "approval_completed":
      return {
        decision: (p.decision === "rejected" ? "rejected" : "approved") as
          | "approved"
          | "rejected",
      } as SupplierAgentEventPayload[T];
    case "case_activated":
      return { supplierName: String(p.supplierName ?? "") } as SupplierAgentEventPayload[T];
    default:
      return {} as SupplierAgentEventPayload[T];
  }
}
