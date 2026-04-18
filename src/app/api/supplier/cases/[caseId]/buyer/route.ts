import { NextResponse } from "next/server";
import { linkSupplierToBuyer } from "@/lib/tools/supplier-onboarding/case-tools";

/** POST /api/supplier/cases/[caseId]/buyer — link_supplier_to_buyer */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ caseId: string }> },
) {
  try {
    const { caseId } = await ctx.params;
    const body = (await req.json()) as { buyerEntityId: string };
    await linkSupplierToBuyer(caseId, body.buyerEntityId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
