import { NextResponse } from "next/server";
import { activateCase } from "@/lib/tools/supplier-onboarding/case-tools";

/** POST — activate_case */
export async function POST(
  _req: Request,
  ctx: { params: Promise<{ caseId: string }> },
) {
  try {
    const { caseId } = await ctx.params;
    await activateCase(caseId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
