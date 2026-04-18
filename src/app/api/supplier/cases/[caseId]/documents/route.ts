import { NextResponse } from "next/server";
import {
  uploadSupplierDocument,
  verifySupplierDocument,
} from "@/lib/tools/supplier-onboarding/case-tools";

/**
 * POST /api/supplier/cases/[caseId]/documents — upload_supplier_document + verify_supplier_document
 * Multipart: docType, file
 */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ caseId: string }> },
) {
  try {
    const { caseId } = await ctx.params;
    const form = await req.formData();
    const docType = form.get("docType");
    const file = form.get("file");
    if (typeof docType !== "string" || !docType) {
      return NextResponse.json({ error: "docType required" }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "file required" }, { status: 400 });
    }
    const { documentId } = await uploadSupplierDocument(
      caseId,
      docType,
      file,
      file.name,
      file.type || "application/octet-stream",
    );
    await verifySupplierDocument(caseId, documentId);
    return NextResponse.json({ ok: true, documentId });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
