import type { A2UIBlock } from "@/lib/a2ui/schema";

/** Reference layouts for the program onboarding rail (Buyer / Supplier / Funder). */
export type OnboardingSurfaceTrack = "live" | "buyer" | "supplier" | "funder";

const expires = "2026-04-18T20:00:00.000Z";

/** Buyer anchor — payables financing, DPO, supplier early liquidity. */
export const onboardingSurfaceBuyer: A2UIBlock[] = [
  {
    kind: "status_panel",
    id: "ref_buy_st",
    title: "Program context",
    subtitle: "Anchor buyer · payables financing",
    metrics: [
      { label: "Facility", value: "PF-MER-09", hint: "EU master", trend: "neutral" },
      { label: "DPO extension", value: "+18d", trend: "up" },
      { label: "Readiness", value: "Risk review", trend: "up" },
    ],
  },
  {
    kind: "card",
    id: "ref_buy_prof",
    title: "Entity profile",
    subtitle: "Registry & LEI",
    body: "Meridian Procurement Ltd — LEI 529900ABCDEF12, tax EU. Anchor obligor on approved supplier base; procurement concentration within program sleeve.",
    meta: ["LEI verified", "Sanctions · clear"],
  },
  {
    kind: "document_collection",
    id: "ref_buy_docs",
    title: "KYC package",
    subtitle: "Buyer track — financial & policy",
    uploadHint: "ERP sync or secure drop — virus scan + clause match on ingest.",
    primaryActionLabel: "Submit package for verification",
    items: [
      {
        id: "b1",
        label: "Audited financial statements (FY)",
        required: true,
        status: "uploaded",
        detail: "FY24 filed · Big Four opinion",
      },
      {
        id: "b2",
        label: "Procurement & payables policy",
        required: true,
        status: "uploaded",
        detail: "Aligned to program master agreement",
      },
      {
        id: "b3",
        label: "Anchor supplier concentration report",
        required: true,
        status: "pending_review",
        detail: "Analyst queue — within covenant",
      },
    ],
  },
  {
    kind: "relationship_graph",
    id: "ref_buy_rel",
    title: "Buyer–supplier–funder graph",
    subtitle: "Edges drive eligibility and draw routing",
    nodes: [
      { id: "n_buy", label: "Meridian", role: "Buyer", tier: "buyer" },
      { id: "n_sup", label: "Northwind SAS", role: "Supplier", tier: "supplier" },
      { id: "n_fun", label: "Apex TF", role: "Funder", tier: "funder" },
    ],
    edges: [
      { from: "n_buy", to: "n_sup", label: "Anchored AR", status: "linked" },
      { from: "n_sup", to: "n_fun", label: "Notification", status: "linked" },
      { from: "n_fun", to: "n_buy", label: "Facility", status: "linked" },
    ],
    linkFields: [
      { id: "anchor", label: "Anchor supplier LEI", type: "text", value: "529900XYZ789" },
    ],
    submitLabel: "Save attestations",
  },
  {
    kind: "risk_eligibility",
    id: "ref_buy_risk",
    title: "Risk review & eligibility",
    scoreLabel: "Shadow band",
    scoreValue: "A",
    eligibility: "eligible",
    summary: "Program rules: jurisdiction, ownership, concentration vs. facility corridor.",
    issues: [
      {
        severity: "info",
        text: "Payables financing eligibility clear — DPO extension within program cap.",
      },
      {
        severity: "info",
        text: "Supplier velocity stable vs. 90d baseline.",
      },
    ],
  },
  {
    kind: "product_cards",
    id: "ref_buy_prod",
    title: "Program & facility",
    description: "Payables financing — extend terms; suppliers access early liquidity.",
    confirmLabel: "Confirm facility selection",
    products: [
      {
        id: "pay_fin",
        name: "Payables financing",
        description:
          "Reverse-style facility — anchor extends DPO; nominated invoices fund early.",
        tag: "Selected",
        eligible: true,
        selected: true,
      },
    ],
  },
  {
    kind: "approval",
    id: "ref_buy_appr",
    title: "Approval packet · buyer onboarding",
    context:
      "Meridian Procurement — payables program PF-MER-09. Dossier, graph, and eligibility complete. Committee sign-off for DPO extension and facility headroom.",
    risk: "low",
    expiresAt: expires,
    actions: {
      approve: "Approve packet",
      reject: "Send back",
      requestChanges: "Request changes",
    },
  },
  {
    kind: "completion",
    id: "ref_buy_done",
    title: "Activation summary",
    badge: "Live",
    body: "Meridian Procurement — payables facility PF-MER-09 activated. DPO extension and supplier early liquidity rails are on.",
    nextActions: [
      "Open Payables & funding for first draw",
      "Extend attestations to additional suppliers",
    ],
  },
];

/** Supplier — invoice discounting, receivables assignment. */
export const onboardingSurfaceSupplier: A2UIBlock[] = [
  {
    kind: "status_panel",
    id: "ref_sup_st",
    title: "Program context",
    subtitle: "Supplier · invoice discounting",
    metrics: [
      { label: "Program", value: "ID-NW-04", trend: "neutral" },
      { label: "Anchor buyer", value: "Meridian", trend: "neutral" },
      { label: "Readiness", value: "Eligibility", trend: "up" },
    ],
  },
  {
    kind: "card",
    id: "ref_sup_prof",
    title: "Entity profile",
    subtitle: "Registry & LEI",
    body: "Northwind Components SAS — LEI 969500ABCDEF34. Originator of receivables against buyer-backed facility; assignment path clean.",
    meta: ["UCC-style filing queued", "Bank verified"],
  },
  {
    kind: "document_collection",
    id: "ref_sup_docs",
    title: "KYC package",
    subtitle: "Supplier track — receivables proof",
    primaryActionLabel: "Submit for verification",
    items: [
      {
        id: "s1",
        label: "Sample invoice pack (90d)",
        required: true,
        status: "uploaded",
        detail: "Matched to anchor master agreement",
      },
      {
        id: "s2",
        label: "Contracts with anchor buyer",
        required: true,
        status: "uploaded",
      },
      {
        id: "s3",
        label: "Verified bank details (IBAN)",
        required: true,
        status: "flagged",
        detail: "Micro-deposit pending — early liquidity gated",
      },
    ],
  },
  {
    kind: "relationship_graph",
    id: "ref_sup_rel",
    title: "Buyer–supplier–funder graph",
    subtitle: "Assignment & notice path",
    nodes: [
      { id: "n_buy", label: "Meridian", role: "Buyer", tier: "buyer" },
      { id: "n_sup", label: "Northwind", role: "Supplier", tier: "supplier" },
      { id: "n_fun", label: "Apex TF", role: "Funder", tier: "funder" },
    ],
    edges: [
      { from: "n_sup", to: "n_buy", label: "Anchored AR", status: "linked" },
      { from: "n_sup", to: "n_fun", label: "Discount line", status: "pending" },
      { from: "n_fun", to: "n_buy", label: "Notice", status: "linked" },
    ],
    submitLabel: "Confirm graph",
  },
  {
    kind: "risk_eligibility",
    id: "ref_sup_risk",
    title: "Risk review & eligibility",
    scoreLabel: "Shadow band",
    scoreValue: "BBB+",
    eligibility: "conditional",
    summary: "Receivable velocity vs. program baseline; one operational flag.",
    issues: [
      {
        severity: "warning",
        text: "Velocity spike vs. 90d — analyst cleared as seasonal (buyer attested).",
      },
      {
        severity: "info",
        text: "Invoice discounting eligible with concentration covenant.",
      },
    ],
  },
  {
    kind: "product_cards",
    id: "ref_sup_prod",
    title: "Program & facility",
    description: "Nominated receivables with buyer acknowledgment.",
    confirmLabel: "Confirm discounting line",
    products: [
      {
        id: "inv_disc",
        name: "Invoice discounting",
        description: "Assign approved invoices; funder funds against clean notice.",
        tag: "Selected",
        eligible: true,
        selected: true,
      },
    ],
  },
  {
    kind: "approval",
    id: "ref_sup_appr",
    title: "Approval packet · supplier onboarding",
    context:
      "Northwind Components — invoice discounting ID-NW-04. KYC complete; bank micro-deposit in progress. Approve to unlock early liquidity post-clearance.",
    risk: "medium",
    expiresAt: expires,
    actions: {
      approve: "Approve packet",
      reject: "Reject",
      requestChanges: "Request changes",
    },
  },
  {
    kind: "completion",
    id: "ref_sup_done",
    title: "Activation summary",
    badge: "Live",
    body: "Northwind Components — invoice discounting ID-NW-04 activated. Early liquidity available after bank verification clears.",
    nextActions: [
      "Assign receivables against buyer acknowledgment",
      "Monitor concentration under program covenants",
    ],
  },
];

/** Funder — participation, risk share, concentration. */
export const onboardingSurfaceFunder: A2UIBlock[] = [
  {
    kind: "status_panel",
    id: "ref_fun_st",
    title: "Program context",
    subtitle: "Funder · participation",
    metrics: [
      { label: "Mandate", value: "SCF-APX-02", trend: "neutral" },
      { label: "Risk share", value: "35%", trend: "neutral" },
      { label: "Readiness", value: "Compliance", trend: "up" },
    ],
  },
  {
    kind: "card",
    id: "ref_fun_prof",
    title: "Entity profile",
    subtitle: "License & capital",
    body: "Apex Trade Finance Bank — banking license EU; tier-1 capital ratio above program minimum. Participation desk cleared for syndicated SCF sleeves.",
    meta: ["AML program attested", "SOC2 current"],
  },
  {
    kind: "document_collection",
    id: "ref_fun_docs",
    title: "KYC package",
    subtitle: "Funder track — policy & limits",
    primaryActionLabel: "Certify package",
    items: [
      {
        id: "f1",
        label: "Banking / lending license",
        required: true,
        status: "uploaded",
      },
      {
        id: "f2",
        label: "Credit policy & concentration limits",
        required: true,
        status: "uploaded",
        detail: "Participation caps per program",
      },
      {
        id: "f3",
        label: "AML / sanctions program certification",
        required: true,
        status: "uploaded",
        detail: "Annual attestation on file",
      },
    ],
  },
  {
    kind: "relationship_graph",
    id: "ref_fun_rel",
    title: "Buyer–supplier–funder graph",
    subtitle: "Participation & facility edges",
    nodes: [
      { id: "n_buy", label: "Meridian", role: "Buyer", tier: "buyer" },
      { id: "n_sup", label: "Northwind", role: "Supplier", tier: "supplier" },
      { id: "n_fun", label: "Apex TF", role: "Funder", tier: "funder" },
    ],
    edges: [
      { from: "n_fun", to: "n_buy", label: "Facility participation", status: "linked" },
      { from: "n_fun", to: "n_sup", label: "Risk pass-through", status: "linked" },
      { from: "n_buy", to: "n_sup", label: "Trade flow", status: "linked" },
    ],
    submitLabel: "Validate participation graph",
  },
  {
    kind: "risk_eligibility",
    id: "ref_fun_risk",
    title: "Risk review & eligibility",
    scoreLabel: "Shadow band",
    scoreValue: "AA−",
    eligibility: "eligible",
    summary: "Funder appetite vs. program concentration and jurisdiction stack.",
    issues: [
      {
        severity: "info",
        text: "Participation funding eligible within tier-1 syndicate rules.",
      },
      {
        severity: "info",
        text: "No material policy exceptions on material entities.",
      },
    ],
  },
  {
    kind: "product_cards",
    id: "ref_fun_prod",
    title: "Program & facility",
    description: "Funded slice of syndicated facilities — defined risk share.",
    confirmLabel: "Confirm participation mandate",
    products: [
      {
        id: "fund_part",
        name: "Funder participation",
        description: "Take a funded slice — concentration and notice rules per program.",
        tag: "Selected",
        eligible: true,
        selected: true,
      },
    ],
  },
  {
    kind: "approval",
    id: "ref_fun_appr",
    title: "Approval packet · funder onboarding",
    context:
      "Apex Trade Finance — participation mandate SCF-APX-02. Compliance, graph, and risk stack complete. Approve to activate funding lines on syndicated programs.",
    risk: "low",
    expiresAt: expires,
    actions: {
      approve: "Approve packet",
      reject: "Reject",
      requestChanges: "Request changes",
    },
  },
  {
    kind: "completion",
    id: "ref_fun_done",
    title: "Activation summary",
    badge: "Live",
    body: "Apex Trade Finance — participation mandate SCF-APX-02 activated. Funded slices available on syndicated program sleeves.",
    nextActions: [
      "Allocate participation tickets per facility",
      "Set covenant alerts under Risk & compliance",
    ],
  },
];

export const onboardingSurfacePresets: Record<
  Exclude<OnboardingSurfaceTrack, "live">,
  A2UIBlock[]
> = {
  buyer: onboardingSurfaceBuyer,
  supplier: onboardingSurfaceSupplier,
  funder: onboardingSurfaceFunder,
};
