import { z } from "zod";

/**
 * A2UI: JSON-driven UI contract for the right-hand dynamic panel.
 * Replace/extend this schema as your A2UI spec solidifies; the renderer in
 * `src/components/a2ui/dynamic-ui-renderer.tsx` maps these nodes to React.
 */
export const a2uiFieldSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(["text", "number", "select", "date"]),
  value: z.union([z.string(), z.number()]).optional(),
  placeholder: z.string().optional(),
  options: z.array(z.string()).optional(),
  /** When present with `options`, parallel list of values (e.g. entity IDs for selects). */
  optionValues: z.array(z.string()).optional(),
});

export const a2uiBlockSchema = z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("card"),
      id: z.string(),
      title: z.string(),
      subtitle: z.string().optional(),
      body: z.string(),
      meta: z.array(z.string()).optional(),
    }),
    z.object({
      kind: z.literal("summary"),
      id: z.string(),
      headline: z.string(),
      bullets: z.array(z.string()),
      footnote: z.string().optional(),
    }),
    z.object({
      kind: z.literal("form"),
      id: z.string(),
      title: z.string(),
      description: z.string().optional(),
      fields: z.array(a2uiFieldSchema),
      submitLabel: z.string().optional(),
      /** When true, fields are editable and submit emits `form_submit` with values (supplier workspace). */
      interactive: z.boolean().optional(),
    }),
    z.object({
      kind: z.literal("approval"),
      id: z.string(),
      title: z.string(),
      context: z.string(),
      risk: z.enum(["low", "medium", "high"]),
      expiresAt: z.string(),
      actions: z.object({
        approve: z.string(),
        reject: z.string(),
        requestChanges: z.string().optional(),
      }),
    }),
    z.object({
      kind: z.literal("table"),
      id: z.string(),
      title: z.string(),
      columns: z.array(z.string()),
      rows: z.array(z.array(z.string())),
    }),
    z.object({
      kind: z.literal("status_panel"),
      id: z.string(),
      title: z.string(),
      subtitle: z.string().optional(),
      metrics: z.array(
        z.object({
          label: z.string(),
          value: z.string(),
          hint: z.string().optional(),
          trend: z.enum(["up", "down", "neutral"]).optional(),
        }),
      ),
    }),
    z.object({
      kind: z.literal("entity_selector"),
      id: z.string(),
      title: z.string(),
      description: z.string().optional(),
      options: z.array(
        z.object({
          id: z.enum(["buyer", "supplier", "funder"]),
          label: z.string(),
          description: z.string(),
          badge: z.string().optional(),
        }),
      ),
    }),
    z.object({
      kind: z.literal("document_collection"),
      id: z.string(),
      title: z.string(),
      subtitle: z.string().optional(),
      uploadHint: z.string().optional(),
      primaryActionLabel: z.string().optional(),
      items: z.array(
        z.object({
          id: z.string(),
          label: z.string(),
          required: z.boolean(),
          status: z.enum([
            "missing",
            "uploaded",
            "pending_review",
            "flagged",
          ]),
          detail: z.string().optional(),
        }),
      ),
      /** When true, show file pickers and emit `document_upload` / `document_verify` actions. */
      uploadable: z.boolean().optional(),
    }),
    z.object({
      kind: z.literal("relationship_graph"),
      id: z.string(),
      title: z.string(),
      subtitle: z.string().optional(),
      nodes: z.array(
        z.object({
          id: z.string(),
          label: z.string(),
          role: z.string(),
          tier: z.enum(["buyer", "supplier", "funder"]).optional(),
        }),
      ),
      edges: z.array(
        z.object({
          from: z.string(),
          to: z.string(),
          label: z.string().optional(),
          status: z.enum(["linked", "pending", "blocked"]),
        }),
      ),
      linkFields: z.array(a2uiFieldSchema).optional(),
      submitLabel: z.string().optional(),
    }),
    z.object({
      kind: z.literal("risk_eligibility"),
      id: z.string(),
      title: z.string(),
      scoreLabel: z.string(),
      scoreValue: z.string(),
      eligibility: z.enum(["pending", "eligible", "conditional", "blocked"]),
      summary: z.string().optional(),
      issues: z.array(
        z.object({
          severity: z.enum(["info", "warning", "critical"]),
          text: z.string(),
        }),
      ),
    }),
    z.object({
      kind: z.literal("product_cards"),
      id: z.string(),
      title: z.string(),
      description: z.string().optional(),
      products: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          description: z.string(),
          tag: z.string().optional(),
          selected: z.boolean().optional(),
          eligible: z.boolean().optional(),
        }),
      ),
      confirmLabel: z.string().optional(),
    }),
    z.object({
      kind: z.literal("completion"),
      id: z.string(),
      title: z.string(),
      body: z.string(),
      badge: z.string().optional(),
      nextActions: z.array(z.string()),
    }),
    /** Single-workspace shell: auth + notices (right rail). Parsed by DynamicUIRenderer. */
    z.object({
      kind: z.literal("workspace_auth"),
      id: z.string(),
      variant: z.enum([
        "login",
        "signup",
        "forgot",
        "verify_pending",
        "success",
      ]),
      title: z.string(),
      subtitle: z.string().optional(),
      emailMasked: z.string().optional(),
    }),
    z.object({
      kind: z.literal("workspace_notice"),
      id: z.string(),
      tone: z.enum(["info", "success", "warning"]),
      title: z.string(),
      body: z.string(),
    }),
  ]);

export type A2UIField = z.infer<typeof a2uiFieldSchema>;
export type A2UIBlock = z.infer<typeof a2uiBlockSchema>;

export function parseA2UIPayload(raw: unknown): A2UIBlock[] {
  const list = z.array(a2uiBlockSchema).safeParse(raw);
  if (list.success) return list.data;
  const single = a2uiBlockSchema.safeParse(raw);
  if (single.success) return [single.data];
  return [];
}
