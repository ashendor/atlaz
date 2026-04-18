import {
  createOpenAIClient,
  resolveOpenAIChatModel,
} from "@/lib/integrations/openai-client";
import { getSupplierCase, listAvailableBuyers } from "@/lib/tools/supplier-onboarding/case-tools";

const SYSTEM_PROMPT = `You are a calm, guided onboarding assistant for supply chain finance — invoice discounting for suppliers.
You never sound like a generic chatbot. Give one clear next step at a time.
Do not mention internal tool names, correlation IDs, raw JSON field names, or system logs.
Use only the case context provided in the user message.`;

/**
 * Guided copilot turn using the OpenAI Chat Completions API.
 *
 * We intentionally avoid \`@openai/agents\` \`run()\` here: the Agents SDK response
 * parser has been observed to throw (e.g. \`Cannot read properties of undefined (reading 'type')\`)
 * on some API responses, which surfaces as HTTP 500 from \`/api/supplier/cases/.../agent\`.
 *
 * MCP: tool functions remain in \`lib/tools/supplier-onboarding/*\` for a future MCP adapter.
 */
export async function runSupplierOnboardingAgent(
  caseId: string,
  userMessage: string,
): Promise<string> {
  const full = await getSupplierCase(caseId);
  const buyers = await listAvailableBuyers();
  const context = {
    stage: full.case.stage,
    supplier: {
      legal_name: full.supplier.legal_name,
      country: full.supplier.country,
      annual_invoice_volume_usd: full.supplier.annual_invoice_volume_usd,
    },
    buyer: full.buyer ? { legal_name: full.buyer.legal_name } : null,
    documents: full.documents.map((d) => ({
      type: d.doc_type,
      status: d.status,
    })),
    eligibility: full.eligibility,
    approval: full.case.approval_status,
    availableBuyers: buyers.map((b) => b.legal_name),
  };

  const userPayload = `Case context (for you only; paraphrase in plain language for the user):\n${JSON.stringify(context, null, 2)}\n\nUser message:\n${userMessage}`;

  const client = createOpenAIClient();
  const model = resolveOpenAIChatModel();

  const completion = await client.chat.completions.create({
    model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPayload },
    ],
    max_tokens: 1024,
  });

  const text = completion.choices[0]?.message?.content?.trim();
  return text || "Tell me what you’d like to do next, or use the panel on the right.";
}
