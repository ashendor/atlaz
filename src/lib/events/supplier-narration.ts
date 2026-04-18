import type { SupplierAgentEventType } from "@/lib/events/supplier-case-events";
import type { ConversationMessage } from "@/lib/ag-ui/workspace-types";

export type SupplierEventRow = {
  id: string;
  event_type: string;
  payload: unknown;
  created_at: string;
};

/**
 * Human-facing lines for the center panel (no internal IDs or tool names).
 */
export function narrationForSupplierEvent(
  type: SupplierAgentEventType,
  payload: Record<string, unknown>,
): string {
  switch (type) {
    case "user_message":
      return String(payload.text ?? "");
    case "copilot_message":
      return String(payload.text ?? "");
    case "case_started":
      return `Your onboarding case ${String(payload.caseNumber ?? "")} is open. Let’s start with your company details on the right.`;
    case "supplier_profile_requested":
      return "Add your company information to continue.";
    case "supplier_profile_saved":
      return `Thanks — we saved ${String(payload.supplierName ?? "your company")}. Next, upload the required documents.`;
    case "document_uploaded":
      return `Received ${String(payload.fileName ?? "your file")}. We’ll verify it next.`;
    case "document_verification_started":
      return "Checking your document…";
    case "document_verified":
      return "Document verified.";
    case "document_rejected":
      return `We couldn’t accept this file: ${String(payload.reason ?? "")}`;
    case "buyer_link_requested":
      return "Documents look good. Link your buyer to continue.";
    case "buyer_linked":
      return `Buyer linked: ${String(payload.buyerName ?? "")}. Run eligibility when you’re ready.`;
    case "eligibility_check_started":
      return "Running eligibility for invoice discounting…";
    case "eligibility_computed":
      return payload.status === "eligible"
        ? "You’re eligible for invoice discounting. Review and submit for approval."
        : "Eligibility needs attention — see the summary and fix the items listed.";
    case "approval_submitted":
      return "Submitted for approval. We’ll notify you when there’s a decision.";
    case "approval_completed":
      return payload.decision === "approved"
        ? "Approved. You can activate your program access next."
        : "This case wasn’t approved. See the notes for detail.";
    case "case_activated":
      return `All set — ${String(payload.supplierName ?? "your company")} is active.`;
    default:
      return "";
  }
}

/** One transcript row per persisted event (chronological). */
export function conversationMessageFromSupplierEvent(
  ev: SupplierEventRow,
): ConversationMessage | null {
  const type = ev.event_type as SupplierAgentEventType;
  const payload = (ev.payload ?? {}) as Record<string, unknown>;
  if (type === "user_message") {
    const text = String(payload.text ?? "").trim();
    if (!text) return null;
    return {
      id: `ev_${ev.id}`,
      role: "user",
      content: text,
      createdAt: ev.created_at,
    };
  }
  if (type === "copilot_message") {
    const text = String(payload.text ?? "").trim();
    if (!text) return null;
    return {
      id: `ev_${ev.id}`,
      role: "assistant",
      content: text,
      createdAt: ev.created_at,
    };
  }
  const line = narrationForSupplierEvent(type, payload).trim();
  if (!line) return null;
  return {
    id: `ev_${ev.id}`,
    role: "assistant",
    content: line,
    createdAt: ev.created_at,
  };
}

export function conversationMessagesFromSupplierEvents(
  events: SupplierEventRow[],
): ConversationMessage[] {
  const out: ConversationMessage[] = [];
  for (const ev of events) {
    const m = conversationMessageFromSupplierEvent(ev);
    if (m) out.push(m);
  }
  return out;
}

export function latestActivitySummaryFromEvents(
  events: SupplierEventRow[],
): string | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const m = conversationMessageFromSupplierEvent(events[i]);
    if (m?.content.trim()) return m.content.trim();
  }
  return null;
}
