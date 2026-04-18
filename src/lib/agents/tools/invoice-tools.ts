/**
 * eInvoicing tools — invoices + counterparties.
 */

import { tool } from "@openai/agents";
import { z } from "zod";
import { createInvoice, listInvoicesForOrganisation } from "@/lib/db/einvoicing";
import { listCounterparties } from "@/lib/db/organisations";
import type { WorkspaceAgentRunContext } from "@/lib/agents/types";

function wctx(
  runContext: { context: unknown } | undefined,
): WorkspaceAgentRunContext {
  if (!runContext) {
    throw new Error("missing_run_context");
  }
  return runContext.context as WorkspaceAgentRunContext;
}

export const listCounterpartiesTool = tool({
  name: "list_counterparties",
  description: "List counterparty relationships for the organisation.",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    const orgId = wctx(runContext).snapshot.organisation?.id;
    if (!orgId) {
      return JSON.stringify({ counterparties: [] });
    }
    const rows = await listCounterparties(orgId);
    return JSON.stringify({ counterparties: rows });
  },
});

export const createInvoiceTool = tool({
  name: "create_invoice",
  description: "Create an invoice row (draft by default).",
  parameters: z.object({
    actingRole: z.enum(["buyer", "supplier"]),
    invoiceNumber: z.string(),
    invoiceDate: z.string(),
    dueDate: z.string(),
    currency: z.string().optional(),
    amount: z.number().min(0),
    taxAmount: z.number().min(0).optional(),
    totalAmount: z.number().min(0),
    counterpartyOrganisationId: z.string().nullable().optional(),
    status: z.string().optional(),
  }),
  strict: true,
  execute: async (input, runContext) => {
    const c = wctx(runContext);
    const orgId = c.snapshot.organisation?.id;
    if (!orgId) {
      return JSON.stringify({ error: "no_organisation" });
    }
    const row = await createInvoice({
      organisationId: orgId,
      actingRole: input.actingRole,
      counterpartyOrganisationId: input.counterpartyOrganisationId ?? null,
      invoiceNumber: input.invoiceNumber,
      invoiceDate: input.invoiceDate,
      dueDate: input.dueDate,
      currency: input.currency ?? "USD",
      amount: input.amount,
      taxAmount: input.taxAmount ?? 0,
      totalAmount: input.totalAmount,
      createdBy: c.authUserId,
      status: input.status ?? "draft",
    });
    await c.refreshSnapshot();
    return JSON.stringify({ invoice: row });
  },
});

export const listInvoicesTool = tool({
  name: "list_invoices",
  description: "List invoices for the organisation (most recently updated first).",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    const orgId = wctx(runContext).snapshot.organisation?.id;
    if (!orgId) {
      return JSON.stringify({ invoices: [] });
    }
    const invoices = await listInvoicesForOrganisation(orgId);
    return JSON.stringify({ invoices });
  },
});

export const getInvoiceSummaryTool = tool({
  name: "get_invoice_summary",
  description: "Aggregate invoice counts by status for quick status panels.",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    const s = wctx(runContext).snapshot;
    return JSON.stringify({
      invoiceSummary: s.invoiceSummary,
      sample: s.invoices.slice(0, 5),
    });
  },
});
