import { getSupabaseAdmin, ONBOARDING_DOCUMENTS_BUCKET } from "@/lib/supabase/admin";
import { completeWorkspaceCaseForSupplierCaseId } from "@/lib/db/workspace";
import {
  REQUIRED_SUPPLIER_DOC_TYPES,
} from "@/lib/constants/supplier-onboarding";
import { computeInvoiceDiscountingEligibility } from "@/lib/tools/invoice-discounting-eligibility";
import type {
  EntityRow,
  OnboardingCaseRow,
  DocumentRow,
  ProductEligibilityRow,
  SupplierCaseFull,
} from "@/types/supplier-onboarding";
import type { SupplierAgentEventType } from "@/lib/events/supplier-case-events";

async function insertAgentEvent(
  caseId: string,
  eventType: SupplierAgentEventType,
  payload: Record<string, unknown>,
) {
  const sb = getSupabaseAdmin();
  const { error } = await sb.from("agent_events").insert({
    case_id: caseId,
    event_type: eventType,
    payload,
  });
  if (error) throw new Error(error.message);
}

function mapEntity(r: Record<string, unknown>): EntityRow {
  return {
    id: r.id as string,
    kind: r.kind as EntityRow["kind"],
    legal_name: r.legal_name as string,
    country: r.country as string,
    lei: (r.lei as string) ?? null,
    tax_id: (r.tax_id as string) ?? null,
    annual_invoice_volume_usd:
      r.annual_invoice_volume_usd != null
        ? Number(r.annual_invoice_volume_usd)
        : null,
    active: Boolean(r.active),
  };
}

function mapCase(r: Record<string, unknown>): OnboardingCaseRow {
  return {
    id: r.id as string,
    case_number: r.case_number as string,
    stage: r.stage as OnboardingCaseRow["stage"],
    supplier_entity_id: r.supplier_entity_id as string,
    buyer_entity_id: (r.buyer_entity_id as string) ?? null,
    approval_status: (r.approval_status as OnboardingCaseRow["approval_status"]) ?? null,
    approval_notes: (r.approval_notes as string) ?? null,
    activated_at: (r.activated_at as string) ?? null,
    created_at: r.created_at as string,
    updated_at: r.updated_at as string,
  };
}

function mapDoc(r: Record<string, unknown>): DocumentRow {
  return {
    id: r.id as string,
    case_id: r.case_id as string,
    doc_type: r.doc_type as string,
    storage_path: r.storage_path as string,
    file_name: r.file_name as string,
    mime_type: (r.mime_type as string) ?? null,
    status: r.status as DocumentRow["status"],
    rejection_reason: (r.rejection_reason as string) ?? null,
  };
}

/** Create a new supplier onboarding case (invoice discounting slice). */
export async function createSupplierCase(): Promise<{ caseId: string; caseNumber: string }> {
  const sb = getSupabaseAdmin();
  const caseNumber = `INV-${Date.now().toString(36).toUpperCase()}`;

  const { data: supplier, error: e1 } = await sb
    .from("entities")
    .insert({
      kind: "supplier",
      legal_name: "",
      country: "",
      active: true,
    })
    .select("id")
    .single();
  if (e1) throw new Error(e1.message);

  const { data: row, error: e2 } = await sb
    .from("onboarding_cases")
    .insert({
      case_number: caseNumber,
      stage: "profile",
      supplier_entity_id: supplier.id,
    })
    .select("id")
    .single();
  if (e2) throw new Error(e2.message);

  const caseId = row.id as string;
  await insertAgentEvent(caseId, "case_started", { caseNumber });
  await insertAgentEvent(caseId, "supplier_profile_requested", {});
  return { caseId, caseNumber };
}

export async function getSupplierCase(caseId: string): Promise<SupplierCaseFull> {
  const sb = getSupabaseAdmin();
  const { data: c, error: ec } = await sb
    .from("onboarding_cases")
    .select("*")
    .eq("id", caseId)
    .single();
  if (ec || !c) throw new Error(ec?.message ?? "Case not found");
  const oc = mapCase(c as Record<string, unknown>);

  const { data: supplier, error: es } = await sb
    .from("entities")
    .select("*")
    .eq("id", oc.supplier_entity_id)
    .single();
  if (es || !supplier) throw new Error(es?.message ?? "Supplier not found");

  let buyer: EntityRow | null = null;
  if (oc.buyer_entity_id) {
    const { data: b } = await sb
      .from("entities")
      .select("*")
      .eq("id", oc.buyer_entity_id)
      .single();
    if (b) buyer = mapEntity(b as Record<string, unknown>);
  }

  const { data: docs } = await sb
    .from("documents")
    .select("*")
    .eq("case_id", caseId)
    .order("created_at", { ascending: true });

  const { data: elig } = await sb
    .from("product_eligibility")
    .select("*")
    .eq("case_id", caseId)
    .order("computed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: appr } = await sb
    .from("approval_tasks")
    .select("id, status")
    .eq("case_id", caseId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const eligibility: ProductEligibilityRow | null = elig
    ? {
        id: elig.id as string,
        case_id: elig.case_id as string,
        product_code: elig.product_code as string,
        status: elig.status as ProductEligibilityRow["status"],
        reasons: (elig.reasons as string[]) ?? [],
        blockers: (elig.blockers as string[]) ?? [],
        next_actions: (elig.next_actions as string[]) ?? [],
        computed_at: elig.computed_at as string,
      }
    : null;

  return {
    case: oc,
    supplier: mapEntity(supplier as Record<string, unknown>),
    buyer,
    documents: (docs ?? []).map((d) => mapDoc(d as Record<string, unknown>)),
    eligibility,
    latestApprovalTask: appr
      ? { id: appr.id as string, status: appr.status as string }
      : null,
  };
}

export type SaveSupplierProfileInput = {
  legal_name: string;
  country: string;
  lei?: string;
  tax_id?: string;
  annual_invoice_volume_usd: number;
};

export async function saveSupplierProfile(
  caseId: string,
  input: SaveSupplierProfileInput,
): Promise<void> {
  if (!input.legal_name?.trim()) throw new Error("Legal name is required.");
  if (!input.country?.trim()) throw new Error("Country is required.");
  if (input.annual_invoice_volume_usd < 0)
    throw new Error("Annual invoice volume must be zero or positive.");

  const full = await getSupplierCase(caseId);
  if (full.case.stage !== "profile") {
    throw new Error("Profile can only be edited at the profile stage.");
  }

  const sb = getSupabaseAdmin();
  const { error: eu } = await sb
    .from("entities")
    .update({
      legal_name: input.legal_name.trim(),
      country: input.country.trim().toUpperCase(),
      lei: input.lei?.trim() || null,
      tax_id: input.tax_id?.trim() || null,
      annual_invoice_volume_usd: input.annual_invoice_volume_usd,
      updated_at: new Date().toISOString(),
    })
    .eq("id", full.case.supplier_entity_id);
  if (eu) throw new Error(eu.message);

  const { error: ec } = await sb
    .from("onboarding_cases")
    .update({
      stage: "documents",
      updated_at: new Date().toISOString(),
    })
    .eq("id", caseId);
  if (ec) throw new Error(ec.message);

  await insertAgentEvent(caseId, "supplier_profile_saved", {
    supplierName: input.legal_name.trim(),
  });
}

export async function uploadSupplierDocument(
  caseId: string,
  docType: string,
  file: File | Blob,
  fileName: string,
  mimeType: string,
): Promise<{ documentId: string }> {
  if (!REQUIRED_SUPPLIER_DOC_TYPES.includes(docType as (typeof REQUIRED_SUPPLIER_DOC_TYPES)[number])) {
    throw new Error(`Unknown document type: ${docType}`);
  }

  const full = await getSupplierCase(caseId);
  if (full.case.stage !== "documents") {
    throw new Error("Documents can only be uploaded during the documents stage.");
  }

  const sb = getSupabaseAdmin();
  const path = `${caseId}/${docType}/${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const buf = await file.arrayBuffer();

  const { error: up } = await sb.storage
    .from(ONBOARDING_DOCUMENTS_BUCKET)
    .upload(path, buf, { contentType: mimeType, upsert: true });
  if (up) throw new Error(up.message);

  const { data: existing } = await sb
    .from("documents")
    .select("id")
    .eq("case_id", caseId)
    .eq("doc_type", docType)
    .maybeSingle();

  let docId: string;
  if (existing?.id) {
    const { error: eu } = await sb
      .from("documents")
      .update({
        storage_path: path,
        file_name: fileName,
        mime_type: mimeType,
        status: "pending",
        rejection_reason: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
    if (eu) throw new Error(eu.message);
    docId = existing.id as string;
  } else {
    const { data: ins, error: ei } = await sb
      .from("documents")
      .insert({
        case_id: caseId,
        doc_type: docType,
        storage_path: path,
        file_name: fileName,
        mime_type: mimeType,
        status: "pending",
      })
      .select("id")
      .single();
    if (ei || !ins) throw new Error(ei?.message ?? "Failed to save document row");
    docId = ins.id as string;
  }

  await insertAgentEvent(caseId, "document_uploaded", {
    documentId: docId,
    docType,
    fileName,
  });

  return { documentId: docId };
}

export async function verifySupplierDocument(caseId: string, documentId: string): Promise<void> {
  const sb = getSupabaseAdmin();
  const { data: d, error: e0 } = await sb
    .from("documents")
    .select("*")
    .eq("id", documentId)
    .eq("case_id", caseId)
    .single();
  if (e0 || !d) throw new Error("Document not found");

  await insertAgentEvent(caseId, "document_verification_started", { documentId });

  const { error: e1 } = await sb
    .from("documents")
    .update({
      status: "verified",
      rejection_reason: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", documentId);
  if (e1) throw new Error(e1.message);

  await sb.from("risk_checks").insert({
    case_id: caseId,
    check_type: "document_verification",
    status: "passed",
    detail: { documentId, docType: d.doc_type },
  });

  await insertAgentEvent(caseId, "document_verified", { documentId });

  const full = await getSupplierCase(caseId);
  const allOk = REQUIRED_SUPPLIER_DOC_TYPES.every((dt) =>
    full.documents.some((x) => x.doc_type === dt && x.status === "verified"),
  );
  if (allOk) {
    await sb
      .from("onboarding_cases")
      .update({ stage: "buyer_link", updated_at: new Date().toISOString() })
      .eq("id", caseId);
    await insertAgentEvent(caseId, "buyer_link_requested", {});
  }
}

export async function listAvailableBuyers(): Promise<EntityRow[]> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("entities")
    .select("*")
    .eq("kind", "buyer")
    .eq("active", true)
    .order("legal_name");
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapEntity(r as Record<string, unknown>));
}

export async function linkSupplierToBuyer(
  caseId: string,
  buyerEntityId: string,
): Promise<void> {
  const full = await getSupplierCase(caseId);
  if (full.case.stage !== "buyer_link") {
    throw new Error("Link a buyer only during the buyer link step.");
  }

  const sb = getSupabaseAdmin();
  const { data: buyer, error: eb } = await sb
    .from("entities")
    .select("*")
    .eq("id", buyerEntityId)
    .eq("kind", "buyer")
    .single();
  if (eb || !buyer) throw new Error("Buyer not found");

  const { error: er } = await sb.from("relationships").upsert(
    {
      supplier_entity_id: full.case.supplier_entity_id,
      buyer_entity_id: buyerEntityId,
      status: "active",
    },
    { onConflict: "supplier_entity_id,buyer_entity_id", ignoreDuplicates: false },
  );
  if (er) throw new Error(er.message);

  const { error: eu } = await sb
    .from("onboarding_cases")
    .update({
      buyer_entity_id: buyerEntityId,
      stage: "eligibility",
      updated_at: new Date().toISOString(),
    })
    .eq("id", caseId);
  if (eu) throw new Error(eu.message);

  await insertAgentEvent(caseId, "buyer_linked", {
    buyerName: (buyer as { legal_name: string }).legal_name,
  });
}

export async function computeInvoiceDiscountingEligibilityForCase(
  caseId: string,
): Promise<ProductEligibilityRow> {
  const full = await getSupplierCase(caseId);
  if (full.case.stage !== "eligibility") {
    throw new Error("Run eligibility only in the eligibility step.");
  }
  if (!full.case.buyer_entity_id) {
    throw new Error("Buyer must be linked first.");
  }

  await insertAgentEvent(caseId, "eligibility_check_started", {});

  const buyerLinked = Boolean(full.case.buyer_entity_id);
  const { data: rel } = await getSupabaseAdmin()
    .from("relationships")
    .select("status")
    .eq("supplier_entity_id", full.case.supplier_entity_id)
    .eq("buyer_entity_id", full.case.buyer_entity_id)
    .maybeSingle();
  const buyerRelationshipActive = rel?.status === "active";

  const result = computeInvoiceDiscountingEligibility({
    supplier: full.supplier,
    buyerLinked,
    buyerRelationshipActive,
    documents: full.documents,
  });

  const sb = getSupabaseAdmin();
  const { data: ins, error } = await sb
    .from("product_eligibility")
    .insert({
      case_id: caseId,
      product_code: result.productCode,
      status: result.status === "eligible" ? "eligible" : "not_eligible",
      reasons: result.reasons,
      blockers: result.blockers,
      next_actions: result.next_actions,
    })
    .select("*")
    .single();
  if (error || !ins) throw new Error(error?.message ?? "Failed to save eligibility");

  await insertAgentEvent(caseId, "eligibility_computed", {
    status: result.status === "eligible" ? "eligible" : "not_eligible",
  });

  const nextStage =
    result.status === "eligible" ? "review_submit" : "eligibility";
  await sb
    .from("onboarding_cases")
    .update({
      stage: nextStage,
      updated_at: new Date().toISOString(),
    })
    .eq("id", caseId);

  return {
    id: ins.id as string,
    case_id: caseId,
    product_code: ins.product_code as string,
    status: ins.status as ProductEligibilityRow["status"],
    reasons: (ins.reasons as string[]) ?? [],
    blockers: (ins.blockers as string[]) ?? [],
    next_actions: (ins.next_actions as string[]) ?? [],
    computed_at: ins.computed_at as string,
  };
}

export async function submitForApproval(caseId: string): Promise<void> {
  const full = await getSupplierCase(caseId);
  if (full.case.stage !== "review_submit") {
    throw new Error("Submit only after eligibility review.");
  }
  if (!full.eligibility || full.eligibility.status !== "eligible") {
    throw new Error("Only eligible cases can be submitted for approval.");
  }

  const sb = getSupabaseAdmin();
  const { data: existing } = await sb
    .from("approval_tasks")
    .select("id")
    .eq("case_id", caseId)
    .eq("status", "pending")
    .maybeSingle();
  if (!existing) {
    await sb.from("approval_tasks").insert({ case_id: caseId, status: "pending" });
  }
  const { error } = await sb
    .from("onboarding_cases")
    .update({
      stage: "approval_pending",
      approval_status: "submitted",
      updated_at: new Date().toISOString(),
    })
    .eq("id", caseId);
  if (error) throw new Error(error.message);

  await insertAgentEvent(caseId, "approval_submitted", {});
}

export async function approveCase(caseId: string, notes?: string): Promise<void> {
  const full = await getSupplierCase(caseId);
  if (full.case.stage !== "approval_pending") {
    throw new Error("Case is not waiting for approval.");
  }

  const sb = getSupabaseAdmin();
  const { data: task } = await sb
    .from("approval_tasks")
    .select("id")
    .eq("case_id", caseId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (task?.id) {
    await sb
      .from("approval_tasks")
      .update({
        status: "approved",
        reviewer_notes: notes ?? null,
        decided_at: new Date().toISOString(),
      })
      .eq("id", task.id);
  }

  const { error } = await sb
    .from("onboarding_cases")
    .update({
      approval_status: "approved",
      approval_notes: notes ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", caseId);
  if (error) throw new Error(error.message);

  await insertAgentEvent(caseId, "approval_completed", { decision: "approved" });
}

export async function rejectCase(caseId: string, notes?: string): Promise<void> {
  const full = await getSupplierCase(caseId);
  if (full.case.stage !== "approval_pending") {
    throw new Error("Case is not waiting for approval.");
  }

  const sb = getSupabaseAdmin();
  const { data: task } = await sb
    .from("approval_tasks")
    .select("id")
    .eq("case_id", caseId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (task?.id) {
    await sb
      .from("approval_tasks")
      .update({
        status: "rejected",
        reviewer_notes: notes ?? null,
        decided_at: new Date().toISOString(),
      })
      .eq("id", task.id);
  }

  const { error } = await sb
    .from("onboarding_cases")
    .update({
      stage: "rejected",
      approval_status: "rejected",
      approval_notes: notes ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", caseId);
  if (error) throw new Error(error.message);

  await insertAgentEvent(caseId, "approval_completed", { decision: "rejected" });
}

export async function listAgentEvents(caseId: string) {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("agent_events")
    .select("id, event_type, payload, created_at")
    .eq("case_id", caseId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function activateCase(caseId: string): Promise<void> {
  const full = await getSupplierCase(caseId);
  if (full.case.approval_status !== "approved") {
    throw new Error("Case must be approved before activation.");
  }
  if (full.case.stage === "active") {
    await completeWorkspaceCaseForSupplierCaseId(caseId);
    return;
  }

  const sb = getSupabaseAdmin();
  const { error } = await sb
    .from("onboarding_cases")
    .update({
      stage: "active",
      activated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", caseId);
  if (error) throw new Error(error.message);

  await insertAgentEvent(caseId, "case_activated", {
    supplierName: full.supplier.legal_name,
  });

  await completeWorkspaceCaseForSupplierCaseId(caseId);
}

/** Persists a copilot turn so the workspace transcript matches Supabase `agent_events`. */
export async function recordSupplierCopilotTurn(
  caseId: string,
  userText: string,
  assistantText: string,
): Promise<void> {
  await insertAgentEvent(caseId, "user_message", { text: userText });
  await insertAgentEvent(caseId, "copilot_message", { text: assistantText });
}
