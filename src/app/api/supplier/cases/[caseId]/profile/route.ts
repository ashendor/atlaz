import { NextResponse } from "next/server";
import { saveSupplierProfile } from "@/lib/tools/supplier-onboarding/case-tools";

/** POST /api/supplier/cases/[caseId]/profile — save_supplier_profile */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ caseId: string }> },
) {
  try {
    const { caseId } = await ctx.params;
    const body = (await req.json()) as {
      legal_name: string;
      country: string;
      lei?: string;
      tax_id?: string;
      annual_invoice_volume_usd: number;
    };
    await saveSupplierProfile(caseId, body);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to save";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
