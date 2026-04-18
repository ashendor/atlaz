import { NextResponse } from "next/server";
import {
  approveCase,
  rejectCase,
  submitForApproval,
} from "@/lib/tools/supplier-onboarding/case-tools";

/** POST — submit_for_approval | approve_case | reject */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ caseId: string }> },
) {
  try {
    const { caseId } = await ctx.params;
    const body = (await req.json()) as {
      action: "submit" | "approve" | "reject";
      notes?: string;
    };
    if (body.action === "submit") {
      await submitForApproval(caseId);
    } else if (body.action === "approve") {
      await approveCase(caseId, body.notes);
    } else if (body.action === "reject") {
      await rejectCase(caseId, body.notes);
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
