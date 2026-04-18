import { NextResponse } from "next/server";
import {
  getSupplierCase,
  listAgentEvents,
  listAvailableBuyers,
} from "@/lib/tools/supplier-onboarding/case-tools";
import { latestActivitySummaryFromEvents } from "@/lib/events/supplier-narration";

/**
 * GET /api/supplier/cases/[caseId] — get_supplier_case (+ buyers for A2UI)
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ caseId: string }> },
) {
  try {
    const { caseId } = await ctx.params;
    const full = await getSupplierCase(caseId);
    const buyers = await listAvailableBuyers();
    const events = await listAgentEvents(caseId);
    const latestActivitySummary = latestActivitySummaryFromEvents(events);
    return NextResponse.json({
      ...full,
      buyers: buyers.map((b) => ({ id: b.id, legal_name: b.legal_name })),
      events,
      latestActivitySummary,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Not found";
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}
