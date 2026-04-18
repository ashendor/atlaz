/**
 * eInvoicing persistence — invoices + status history (service role).
 */

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { InvoiceRow } from "@/types/workspace";

export async function listInvoicesForOrganisation(
  organisationId: string,
): Promise<InvoiceRow[]> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("invoices")
    .select("*")
    .eq("organisation_id", organisationId)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as InvoiceRow[]) ?? [];
}

export async function createInvoice(input: {
  organisationId: string;
  actingRole: "buyer" | "supplier";
  counterpartyOrganisationId: string | null;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  currency: string;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  createdBy: string;
  status?: string;
}): Promise<InvoiceRow> {
  const sb = getSupabaseAdmin();
  const status = input.status ?? "draft";
  const { data, error } = await sb
    .from("invoices")
    .insert({
      organisation_id: input.organisationId,
      acting_role: input.actingRole,
      counterparty_organisation_id: input.counterpartyOrganisationId,
      invoice_number: input.invoiceNumber,
      invoice_date: input.invoiceDate,
      due_date: input.dueDate,
      currency: input.currency,
      amount: input.amount,
      tax_amount: input.taxAmount,
      total_amount: input.totalAmount,
      status,
      created_by: input.createdBy,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  const row = data as InvoiceRow;
  await sb.from("invoice_status_history").insert({
    invoice_id: row.id,
    status,
    note: "Created",
  });
  return row;
}

export async function updateInvoiceStatus(
  invoiceId: string,
  organisationId: string,
  status: string,
  note?: string,
): Promise<void> {
  const sb = getSupabaseAdmin();
  const { error: e1 } = await sb
    .from("invoices")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", invoiceId)
    .eq("organisation_id", organisationId);
  if (e1) throw new Error(e1.message);
  await sb.from("invoice_status_history").insert({
    invoice_id: invoiceId,
    status,
    note: note ?? null,
  });
}
