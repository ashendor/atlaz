import type { DynamicBlock } from "@/lib/a2ui/dynamic/types";

/** Supplier — invoice-led onboarding stack */
export const supplierOnboardingBlocks: DynamicBlock[] = [
  {
    type: "form",
    id: "sup_profile",
    title: "Supplier details",
    description: "Pre-filled from directory — confirm before KYC seal.",
    submitLabel: "Save & continue",
    fields: [
      {
        id: "legal",
        label: "Legal name",
        type: "text",
        value: "Northwind Components SAS",
      },
      {
        id: "industry",
        label: "Industry",
        type: "select",
        value: "Industrial components",
        options: ["Industrial components", "Electronics", "Logistics"],
      },
      {
        id: "inv_vol",
        label: "Annual invoice volume (USD)",
        type: "number",
        value: 42_000_000,
      },
      {
        id: "notes",
        label: "Anchor buyer context",
        type: "textarea",
        value: "Primary AR program with Meridian Procurement Ltd.",
        placeholder: "Optional narrative for credit",
      },
    ],
  },
  {
    type: "document_checklist",
    id: "sup_docs",
    title: "Trade documents",
    subtitle: "Required for supplier sleeve",
    primaryActionLabel: "Mark checklist complete",
    items: [
      {
        id: "i1",
        label: "90-day invoice sample",
        status: "complete",
        required: true,
      },
      {
        id: "i2",
        label: "Buyer master agreement",
        status: "in_review",
        required: true,
        detail: "Clause match running",
      },
      {
        id: "i3",
        label: "Bank verification",
        status: "pending",
        required: true,
      },
    ],
  },
  {
    type: "upload_panel",
    id: "sup_upload",
    title: "Add supporting files",
    hint: "Invoices, delivery proofs, or ERP extracts — encrypted at rest.",
    accept: ".pdf,.csv",
    primaryActionLabel: "Upload to vault",
  },
  {
    type: "eligibility",
    id: "sup_elig",
    title: "Program eligibility",
    status: "conditional",
    summary: "Eligible for invoice discounting pending bank micro-deposit.",
    bullets: [
      "Buyer concentration within corridor",
      "No adverse media in last 12 months",
    ],
  },
];

/** Buyer — anchor program */
export const buyerOnboardingBlocks: DynamicBlock[] = [
  {
    type: "form",
    id: "buy_profile",
    title: "Buyer program profile",
    submitLabel: "Confirm profile",
    fields: [
      {
        id: "co",
        label: "Company",
        type: "text",
        value: "Meridian Procurement Ltd",
      },
      {
        id: "turn",
        label: "Annual turnover (USD)",
        type: "number",
        value: 1_240_000_000,
      },
      {
        id: "proc",
        label: "Procurement volume (USD)",
        type: "number",
        value: 890_000_000,
      },
    ],
  },
  {
    type: "relationship_card",
    id: "buy_rel",
    title: "Program participants",
    subtitle: "Intended obligor graph",
    nodes: [
      { id: "b1", label: "Meridian Procurement", role: "Buyer" },
      { id: "s1", label: "Northwind Components", role: "Supplier" },
      { id: "f1", label: "Apex Trade Finance", role: "Funder" },
    ],
    edges: [
      { from: "s1", to: "b1", label: "Supply", status: "linked" },
      { from: "b1", to: "f1", label: "SCF facility", status: "pending" },
    ],
  },
  {
    type: "risk_summary",
    id: "buy_risk",
    title: "Counterparty risk snapshot",
    scoreLabel: "Internal grade",
    scoreValue: "A",
    metrics: [
      { label: "DPO target", value: "62d", hint: "vs 58d sector" },
      { label: "Supplier count", value: "128", hint: "active" },
      { label: "Limit headroom", value: "$840M", hint: "facility" },
    ],
  },
  {
    type: "approval",
    id: "buy_appr",
    title: "Activate payables program",
    context:
      "Enable Meridian anchor payables financing with standard covenants and reporting.",
    riskLevel: "low",
    expiresAt: "2026-04-20T18:00:00.000Z",
    actions: {
      approve: "Activate",
      reject: "Defer",
      requestChanges: "Revise terms",
    },
  },
];

/** Funder — bank participation */
export const funderOnboardingBlocks: DynamicBlock[] = [
  {
    type: "form",
    id: "fun_profile",
    title: "Institution profile",
    submitLabel: "Submit",
    fields: [
      {
        id: "name",
        label: "Institution",
        type: "text",
        value: "Apex Trade Finance Bank",
      },
      {
        id: "jur",
        label: "Primary jurisdiction",
        type: "select",
        value: "United Kingdom",
        options: ["United Kingdom", "Luxembourg", "Singapore"],
      },
      {
        id: "cap",
        label: "Lending capacity (USD)",
        type: "number",
        value: 5_000_000_000,
      },
    ],
  },
  {
    type: "risk_summary",
    id: "fun_risk",
    title: "Regulatory & credit posture",
    scoreLabel: "Shadow rating",
    scoreValue: "AA−",
    metrics: [
      { label: "Basel III", value: "Compliant", hint: "last audit" },
      { label: "Concentration", value: "12%", hint: "SCF sleeve" },
      { label: "NPL trend", value: "Flat", hint: "YoY" },
    ],
  },
  {
    type: "eligibility",
    id: "fun_elig",
    title: "Participation eligibility",
    status: "eligible",
    summary: "Approved for syndicated SCF participation within tier-1 programs.",
    bullets: ["License verified", "AML program attested"],
  },
  {
    type: "success_summary",
    id: "fun_done",
    title: "Liquidity sleeve ready",
    badge: "Connected",
    body: "Apex can subscribe to program tranches. Limits refresh nightly from your credit engine feed.",
    nextSteps: [
      "Set participation caps in Admin",
      "Map legal agreements to program templates",
    ],
  },
];

/** Mixed — end-to-end slice for demos */
export const programOverviewBlocks: DynamicBlock[] = [
  {
    type: "document_checklist",
    id: "ov_docs",
    title: "Cross-entity checklist",
    items: [
      { id: "a", label: "KYC refresh", status: "complete", required: true },
      { id: "b", label: "Legal opinions", status: "pending", required: true },
      { id: "c", label: "Insurance", status: "error", required: false, detail: "Renewal overdue" },
    ],
    primaryActionLabel: "Acknowledge",
  },
  {
    type: "relationship_card",
    id: "ov_graph",
    title: "Live edges",
    nodes: [
      { id: "x", label: "Buyer org", role: "Buyer" },
      { id: "y", label: "Supplier org", role: "Supplier" },
      { id: "z", label: "Funder org", role: "Funder" },
    ],
    edges: [
      { from: "y", to: "x", status: "linked" },
      { from: "x", to: "z", status: "blocked" },
    ],
  },
  {
    type: "upload_panel",
    id: "ov_up",
    title: "Bulk covenant upload",
    hint: "ZIP of PDFs — virus scan + hash logged.",
    primaryActionLabel: "Send to vault",
  },
  {
    type: "success_summary",
    id: "ov_ok",
    title: "Demo payload loaded",
    body: "This stack is 100% JSON — swap `parseDynamicBlocks(agentJson)` in your transport layer.",
    nextSteps: ["Wire SSE", "Map tool calls", "Persist approvals"],
  },
];

export const dynamicJsonSamples = {
  supplier: supplierOnboardingBlocks,
  buyer: buyerOnboardingBlocks,
  funder: funderOnboardingBlocks,
  program: programOverviewBlocks,
} as const;
