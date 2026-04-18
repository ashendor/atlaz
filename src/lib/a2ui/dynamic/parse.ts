import { z } from "zod";
import type { DynamicBlock } from "@/lib/a2ui/dynamic/types";

const fieldSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(["text", "number", "select", "date", "textarea"]),
  value: z.union([z.string(), z.number()]).optional(),
  placeholder: z.string().optional(),
  options: z.array(z.string()).optional(),
  required: z.boolean().optional(),
});

const formBlock = z.object({
  type: z.literal("form"),
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  fields: z.array(fieldSchema),
  submitLabel: z.string().optional(),
});

const documentChecklistBlock = z.object({
  type: z.literal("document_checklist"),
  id: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  items: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      status: z.enum(["pending", "complete", "error", "in_review"]),
      required: z.boolean().optional(),
      detail: z.string().optional(),
    }),
  ),
  primaryActionLabel: z.string().optional(),
});

const uploadPanelBlock = z.object({
  type: z.literal("upload_panel"),
  id: z.string(),
  title: z.string(),
  hint: z.string().optional(),
  accept: z.string().optional(),
  primaryActionLabel: z.string().optional(),
});

const relationshipCardBlock = z.object({
  type: z.literal("relationship_card"),
  id: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  nodes: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      role: z.string(),
    }),
  ),
  edges: z
    .array(
      z.object({
        from: z.string(),
        to: z.string(),
        label: z.string().optional(),
        status: z.enum(["linked", "pending", "blocked"]).optional(),
      }),
    )
    .optional(),
});

const riskSummaryBlock = z.object({
  type: z.literal("risk_summary"),
  id: z.string(),
  title: z.string(),
  scoreLabel: z.string().optional(),
  scoreValue: z.string().optional(),
  metrics: z.array(
    z.object({
      label: z.string(),
      value: z.string(),
      hint: z.string().optional(),
    }),
  ),
});

const eligibilityBlock = z.object({
  type: z.literal("eligibility"),
  id: z.string(),
  title: z.string(),
  status: z.enum(["eligible", "conditional", "blocked"]),
  summary: z.string().optional(),
  bullets: z.array(z.string()).optional(),
});

const approvalBlock = z.object({
  type: z.literal("approval"),
  id: z.string(),
  title: z.string(),
  context: z.string(),
  riskLevel: z.enum(["low", "medium", "high"]).optional(),
  expiresAt: z.string().optional(),
  actions: z.object({
    approve: z.string(),
    reject: z.string(),
    requestChanges: z.string().optional(),
  }),
});

const successSummaryBlock = z.object({
  type: z.literal("success_summary"),
  id: z.string(),
  title: z.string(),
  body: z.string(),
  badge: z.string().optional(),
  nextSteps: z.array(z.string()).optional(),
});

const dynamicBlockSchema = z.discriminatedUnion("type", [
  formBlock,
  documentChecklistBlock,
  uploadPanelBlock,
  relationshipCardBlock,
  riskSummaryBlock,
  eligibilityBlock,
  approvalBlock,
  successSummaryBlock,
]);

/**
 * Parse arbitrary JSON into validated blocks. Invalid nodes are skipped when
 * parsing an array; wholly invalid payloads yield [].
 */
export function parseDynamicBlocks(raw: unknown): DynamicBlock[] {
  if (raw == null) return [];

  const normalized = normalizeLegacyShape(raw);

  if (Array.isArray(normalized)) {
    const out: DynamicBlock[] = [];
    for (const item of normalized) {
      const r = dynamicBlockSchema.safeParse(item);
      if (r.success) out.push(r.data);
    }
    return out;
  }

  if (
    typeof normalized === "object" &&
    normalized !== null &&
    "blocks" in normalized &&
    Array.isArray((normalized as { blocks: unknown }).blocks)
  ) {
    return parseDynamicBlocks((normalized as { blocks: unknown[] }).blocks);
  }

  const single = dynamicBlockSchema.safeParse(normalized);
  return single.success ? [single.data] : [];
}

/** Shallow: `kind` → `type` when agents emit AG-UI-style `kind`. */
function normalizeLegacyShape(input: unknown): unknown {
  if (Array.isArray(input)) {
    return input.map((item) => normalizeLegacyShape(item));
  }
  if (input && typeof input === "object" && !Array.isArray(input)) {
    const o = input as Record<string, unknown>;
    if (o.type == null && typeof o.kind === "string") {
      return { ...o, type: o.kind };
    }
  }
  return input;
}
