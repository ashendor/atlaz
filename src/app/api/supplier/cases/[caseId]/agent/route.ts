import { APIError } from "openai";
import { NextResponse } from "next/server";
import { runSupplierOnboardingAgent } from "@/lib/agent/supplier-onboarding-agent";
import { recordSupplierCopilotTurn } from "@/lib/tools/supplier-onboarding/case-tools";

export const maxDuration = 120;

/**
 * POST /api/supplier/cases/[caseId]/agent — guided copilot turn (OpenAI Chat Completions).
 */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ caseId: string }> },
) {
  try {
    const { caseId } = await ctx.params;
    const body = (await req.json()) as { message: string };
    if (!body.message?.trim()) {
      return NextResponse.json({ error: "message required" }, { status: 400 });
    }
    const userText = body.message.trim();
    const text = await runSupplierOnboardingAgent(caseId, userText);
    await recordSupplierCopilotTurn(caseId, userText, text);
    return NextResponse.json({ assistantMessage: text });
  } catch (e) {
    if (e instanceof APIError) {
      if (e.status === 429) {
        return NextResponse.json(
          {
            error:
              "OpenAI quota or rate limit reached. Add credits or check billing at https://platform.openai.com/account/billing — then try again. You can still finish onboarding with the panel on the right.",
          },
          { status: 429 },
        );
      }
      if (e.status === 401) {
        return NextResponse.json(
          {
            error:
              "OpenAI rejected the API key (401). Confirm OPENAI_API_KEY in .env.local matches a valid key from https://platform.openai.com/api-keys",
          },
          { status: 401 },
        );
      }
      if (e.status === 403) {
        return NextResponse.json(
          {
            error:
              "OpenAI denied this request (403). Check that the key has access to the chosen model and that the project/org allows API usage.",
          },
          { status: 403 },
        );
      }
    }
    const msg = e instanceof Error ? e.message : "Agent failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
