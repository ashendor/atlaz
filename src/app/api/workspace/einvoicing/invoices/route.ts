import { NextResponse } from "next/server";
import { getUserFromBearer } from "@/lib/auth/request-user";
import { getUserProfile } from "@/lib/db/workspace";
import { ensureDefaultOrganisation } from "@/lib/db/organisations";
import { createInvoice, listInvoicesForOrganisation } from "@/lib/db/einvoicing";

export async function GET(request: Request) {
  const { user, error } = await getUserFromBearer(request);
  if (error === "missing_token" || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const profile = await getUserProfile(user.id);
    if (!profile) return NextResponse.json({ error: "no_profile" }, { status: 400 });
    const org = await ensureDefaultOrganisation(user.id, profile);
    const invoices = await listInvoicesForOrganisation(org.id);
    return NextResponse.json({ invoices });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "list_failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, error } = await getUserFromBearer(request);
  if (error === "missing_token" || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    actingRole?: "buyer" | "supplier";
    counterpartyOrganisationId?: string | null;
    invoiceNumber?: string;
    invoiceDate?: string;
    dueDate?: string;
    currency?: string;
    amount?: number;
    taxAmount?: number;
    totalAmount?: number;
    status?: string;
  };

  if (!body.invoiceNumber?.trim() || !body.invoiceDate || !body.dueDate) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  try {
    const profile = await getUserProfile(user.id);
    if (!profile) return NextResponse.json({ error: "no_profile" }, { status: 400 });
    const org = await ensureDefaultOrganisation(user.id, profile);
    const actingRole = body.actingRole ?? "supplier";
    const amount = body.amount ?? 0;
    const tax = body.taxAmount ?? 0;
    const total = body.totalAmount ?? amount + tax;

    const invoice = await createInvoice({
      organisationId: org.id,
      actingRole,
      counterpartyOrganisationId: body.counterpartyOrganisationId ?? null,
      invoiceNumber: body.invoiceNumber.trim(),
      invoiceDate: body.invoiceDate,
      dueDate: body.dueDate,
      currency: body.currency ?? "USD",
      amount,
      taxAmount: tax,
      totalAmount: total,
      createdBy: user.id,
      status: body.status ?? "draft",
    });

    return NextResponse.json({ invoice });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "create_failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
