import { NextResponse } from "next/server";
import { computeInvoiceDiscountingEligibilityForCase } from "@/lib/tools/supplier-onboarding/case-tools";

/** POST — compute_invoice_discounting_eligibility */
export async function POST(
  _req: Request,
  ctx: { params: Promise<{ caseId: string }> },
) {
  try {
    const { caseId } = await ctx.params;
    const row = await computeInvoiceDiscountingEligibilityForCase(caseId);
    return NextResponse.json({ ok: true, eligibility: row });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
