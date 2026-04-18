import { NextResponse } from "next/server";
import { createSupplierCase } from "@/lib/tools/supplier-onboarding/case-tools";

/**
 * POST /api/supplier/cases — create_supplier_case
 * MCP: expose the same handler via a tool adapter later.
 */
export async function POST() {
  try {
    const { caseId, caseNumber } = await createSupplierCase();
    return NextResponse.json({ caseId, caseNumber });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to create case";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
