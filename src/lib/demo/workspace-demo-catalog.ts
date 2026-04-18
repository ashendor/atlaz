import type { A2UIBlock } from "@/lib/a2ui/schema";
import type { ConversationMessage, ToolActivity } from "@/lib/ag-ui/workspace-types";

/**
 * Static demo payloads for the internal workspace playground (`/workspace`) only.
 * Not used for supplier onboarding.
 */

export const demoInitialMessages: ConversationMessage[] = [
  {
    id: "m1",
    role: "user",
    content:
      "Re-run this supplier against the payables program: validate KYC package, relationship dossier, and eligibility before we lift facility headroom for early liquidity.",
    createdAt: "2026-04-16T15:00:00.000Z",
  },
  {
    id: "m2",
    role: "assistant",
    content:
      "Applying program rules to the dossier — registry, buyer concentration, and covenant tests in flight. Tool runs populate below; the right rail streams facility forms, risk review, and approval packet as each gate clears.",
    createdAt: "2026-04-16T15:06:40.000Z",
  },
];

export const demoToolActivities: ToolActivity[] = [
  {
    id: "t1",
    name: "scf.kyc.verify_counterparty",
    phase: "completed",
    latencyMs: 842,
    detail: "Registry + sanctions aligned for anchor buyer linkage.",
  },
  {
    id: "t2",
    name: "scf.program.eligibility_evaluate",
    phase: "running",
    detail: "Scoring facility headroom vs. program limits, DPO extension, and tenor.",
  },
  {
    id: "t3",
    name: "scf.txn.readiness_preview",
    phase: "queued",
    detail: "Queued pending eligibility — then dry-run funding readiness.",
  },
];

export const demoA2UICatalog: A2UIBlock[] = [
  {
    kind: "status_panel",
    id: "st1",
    title: "Program link",
    subtitle: "Facility rail",
    metrics: [
      { label: "Session", value: "ses_8f2c…", hint: "EU-West" },
      { label: "Program", value: "RF-12A", trend: "neutral" },
      { label: "Readiness", value: "Risk review", trend: "up" },
    ],
  },
  {
    kind: "card",
    id: "c1",
    title: "Facility headroom",
    subtitle: "Northwind · Reverse factoring",
    body: "Outstanding receivables $42.8M vs program corridor $38–45M. Concentration within buyer covenant; one invoice set pending verification.",
    meta: ["Anchor: Contoso Retail", "DSO: 41d"],
  },
  {
    kind: "summary",
    id: "s1",
    headline: "Eligibility",
    bullets: [
      "Buyer payment history clears program tier for limit lift.",
      "Supplier KYC package current; ownership unchanged.",
      "Approval packet required above $4.0M notional.",
    ],
    footnote: "scf.program.eligibility_evaluate — confirm before release.",
  },
  {
    kind: "form",
    id: "f1",
    title: "Facility adjustment",
    description: "Update tenor or notional before routing to approval.",
    submitLabel: "Stage for approval",
    fields: [
      {
        id: "roll",
        label: "Effective date",
        type: "date",
        value: "2026-04-22",
      },
      {
        id: "notional",
        label: "Notional (USD)",
        type: "number",
        value: 4_200_000,
      },
      {
        id: "desk",
        label: "Program desk",
        type: "select",
        value: "Trade finance",
        options: ["Trade finance", "Working capital", "Confirming"],
      },
    ],
  },
  {
    kind: "approval",
    id: "a1",
    title: "Facility limit increase",
    context:
      "Requested +$4.2M notional under reverse-factoring RF-12A for Northwind / Contoso. Dossier complete; eligibility checks passed.",
    risk: "medium",
    expiresAt: "2026-04-16T18:30:00.000Z",
    actions: { approve: "Approve", reject: "Send back" },
  },
  {
    kind: "table",
    id: "tb1",
    title: "Stress snapshot",
    columns: ["Scenario", "Coverage", "Status"],
    rows: [
      ["Base case", "1.12×", "ok"],
      ["Buyer delay +30d", "0.94×", "watch"],
      ["Anchor default", "0.71×", "breach"],
    ],
  },
];
