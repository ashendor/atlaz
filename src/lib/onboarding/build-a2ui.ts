import type { A2UIBlock } from "@/lib/a2ui/schema";
import { entityDisplayName } from "@/lib/onboarding/entity-meta";
import { profileFormFields } from "@/lib/onboarding/profile-fields";
import type {
  EntityType,
  OnboardingFriction,
  OnboardingStageId,
} from "@/lib/onboarding/types";

function entitySelectorBlocks(): A2UIBlock[] {
  return [
    {
      kind: "entity_selector",
      id: "pick",
      title: "How are you joining?",
      description: "Choose the role that best describes your company. You can change this later if needed.",
      options: [
        {
          id: "buyer",
          label: "Buyer",
          description:
            "You purchase goods or services and want to extend payment terms for suppliers.",
          badge: "Buyer",
        },
        {
          id: "supplier",
          label: "Supplier",
          description:
            "You sell to a buyer and want early payment on approved invoices.",
          badge: "Supplier",
        },
        {
          id: "funder",
          label: "Funder",
          description:
            "You provide funding as a bank or lender within an agreed program.",
          badge: "Funder",
        },
      ],
    },
  ];
}

function documentItems(
  entity: EntityType,
  friction: OnboardingFriction,
): A2UIBlock & { kind: "document_collection" } {
  const base = {
    kind: "document_collection" as const,
    id: "docs",
    title: "Documents we need",
    subtitle: "Upload the files listed below. We’ll review each one for you.",
    uploadHint: "PDF or image files work best. We scan every upload for safety and clarity.",
    primaryActionLabel: "Submit for review",
  };

  switch (entity) {
    case "buyer":
      return {
        ...base,
        items: [
          {
            id: "fs",
            label: "Audited financial statements (FY)",
            required: true,
            status: friction.missingDocument ? "missing" : "uploaded",
            detail: friction.missingDocument
              ? "Still needed to continue."
              : "Received and cleared.",
          },
          {
            id: "inc",
            label: "Certificate of incorporation",
            required: true,
            status: "uploaded",
          },
          {
            id: "pc",
            label: "Master procurement framework",
            required: true,
            status: friction.riskFlag ? "flagged" : "pending_review",
            detail: friction.riskFlag
              ? "Needs a quick review — see notes."
              : "Looks good.",
          },
        ],
      };
    case "supplier":
      return {
        ...base,
        items: [
          {
            id: "inv",
            label: "Sample invoice pack (90d)",
            required: true,
            status: "uploaded",
          },
          {
            id: "bc",
            label: "Contracts with anchor buyer",
            required: true,
            status: friction.missingDocument ? "missing" : "uploaded",
            detail: friction.missingDocument
              ? "Still needed to continue."
              : "Linked to your buyer agreement.",
          },
          {
            id: "bank",
            label: "Verified bank details (SWIFT/IBAN)",
            required: true,
            status: "pending_review",
            detail: "Bank check in progress.",
          },
        ],
      };
    case "funder":
      return {
        ...base,
        items: [
          {
            id: "lic",
            label: "Banking / lending license",
            required: true,
            status: "uploaded",
          },
          {
            id: "comp",
            label: "Compliance certifications (AML / KYC program)",
            required: true,
            status: friction.riskFlag ? "flagged" : "uploaded",
            detail: friction.riskFlag
              ? "Certification may need updating."
              : "Received.",
          },
          {
            id: "cpol",
            label: "Credit policy & concentration limits",
            required: true,
            status: friction.missingDocument ? "missing" : "pending_review",
            detail: friction.missingDocument
              ? "Please upload this file."
              : "Under review.",
          },
        ],
      };
    default: {
      const _e: never = entity;
      return _e;
    }
  }
}

function relationshipBlock(
  entity: EntityType,
  friction: OnboardingFriction,
): A2UIBlock {
  const b = entityDisplayName.buyer;
  const s = entityDisplayName.supplier;
  const f = entityDisplayName.funder;

  const edges =
    entity === "buyer"
      ? [
          { from: "n_sup", to: "n_buy", label: "Supply contract", status: "linked" as const },
          {
            from: "n_buy",
            to: "n_fun",
            label: "SCF program",
            status: (friction.incompleteRelationship ? "pending" : "linked") as
              | "pending"
              | "linked",
          },
          { from: "n_sup", to: "n_fun", label: "Risk pass-through", status: "pending" as const },
        ]
      : entity === "supplier"
        ? [
            { from: "n_sup", to: "n_buy", label: "Anchored AR", status: "linked" as const },
            {
              from: "n_buy",
              to: "n_fun",
              label: "Program funding",
              status: (friction.incompleteRelationship ? "blocked" : "linked") as
                | "blocked"
                | "linked",
            },
            { from: "n_sup", to: "n_fun", label: "Notification path", status: "pending" as const },
          ]
        : [
            { from: "n_fun", to: "n_buy", label: "Facility", status: "linked" as const },
            {
              from: "n_fun",
              to: "n_sup",
              label: "Confirming participation",
              status: (friction.incompleteRelationship ? "pending" : "linked") as
                | "pending"
                | "linked",
            },
            { from: "n_sup", to: "n_buy", label: "Obligor chain", status: "pending" as const },
          ];

  return {
    kind: "relationship_graph",
    id: "rel",
    title: "Link your trading partners",
    subtitle: "Tell us who you buy from, sell to, or fund — we use this to route payments correctly.",
    nodes: [
      { id: "n_buy", label: b, role: "Buyer", tier: "buyer" },
      { id: "n_sup", label: s, role: "Supplier", tier: "supplier" },
      { id: "n_fun", label: f, role: "Funder", tier: "funder" },
    ],
    edges,
    linkFields: [
      {
        id: "anchor",
        label: "Partner reference",
        type: "text",
        value: "CP-MER-0092",
        placeholder: "Search or paste ID",
      },
      {
        id: "limit",
        label: "Facility limit (USD)",
        type: "number",
        value: 25_000_000,
      },
    ],
    submitLabel: "Save partner links",
  };
}

function riskBlock(
  entity: EntityType,
  friction: OnboardingFriction,
): A2UIBlock {
  const score =
    entity === "funder" ? "AA−" : entity === "buyer" ? "A" : "BBB+";
  return {
    kind: "risk_eligibility",
    id: "risk",
    title: "Risk & eligibility",
    scoreLabel: "Credit band (indicative)",
    scoreValue: score,
    eligibility: friction.riskFlag ? "conditional" : "eligible",
    summary:
      "Here’s what we checked. Anything marked needs attention before you can go live.",
    issues: [
      {
        severity: friction.riskFlag ? "warning" : "info",
        text: friction.riskFlag
          ? "We flagged the region — we may ask for extra detail."
          : "Region looks acceptable for this program.",
      },
      {
        severity: friction.riskFlag ? "warning" : "info",
        text: friction.riskFlag
          ? "Payment patterns look unusual — we may review further."
          : "Payment patterns look normal.",
      },
      {
        severity: friction.incompleteRelationship ? "warning" : "info",
        text: friction.incompleteRelationship
          ? "A partner link is still missing — finish it on the previous step."
          : "Partner links look complete.",
      },
      {
        severity: friction.missingDocument ? "critical" : "info",
        text: friction.missingDocument
          ? "We’re still missing a required document."
          : "Documents look complete for now.",
      },
    ],
  };
}

function productBlock(
  entity: EntityType,
  selectedProductId: string | null,
): A2UIBlock {
  const products =
    entity === "buyer"
      ? [
          {
            id: "pay_fin",
            name: "Payables financing",
            description:
              "Extend payment terms for suppliers while they get paid earlier on approved invoices.",
            tag: "Payables",
            eligible: true,
            selected: selectedProductId === "pay_fin" || selectedProductId === null,
          },
        ]
      : entity === "supplier"
        ? [
            {
              id: "inv_disc",
              name: "Invoice discounting",
              description:
                "Get paid sooner on selected invoices your buyer has approved.",
              tag: "Receivables",
              eligible: true,
              selected: selectedProductId === "inv_disc" || selectedProductId === null,
            },
          ]
        : [
            {
              id: "fund_part",
              name: "Participation funding",
              description:
                "Join a shared facility with clear limits on how much you fund.",
              tag: "Liquidity",
              eligible: true,
              selected: selectedProductId === "fund_part" || selectedProductId === null,
            },
          ];

  const adjusted = products.map((p) => ({
    ...p,
    selected: p.id === (selectedProductId ?? products[0]?.id),
  }));

  return {
    kind: "product_cards",
    id: "products",
    title: "Choose your program",
    description: "Pick the option that matches how you want to use supply chain finance.",
    products: adjusted,
    confirmLabel: "Confirm and continue",
  };
}

export function buildOnboardingA2UI(params: {
  stage: OnboardingStageId;
  entity: EntityType | null;
  friction: OnboardingFriction;
  selectedProductId: string | null;
}): A2UIBlock[] {
  const { stage, entity, friction, selectedProductId } = params;

  if (!entity) {
    if (stage !== 1) {
      return [
        {
          kind: "card",
          id: "need_entity",
          title: "Choose your role first",
          body: "Go back to the first step and select Buyer, Supplier, or Funder before continuing.",
        },
      ];
    }
    return entitySelectorBlocks();
  }

  switch (stage) {
    case 1:
      return entitySelectorBlocks();
    case 2:
      return [
        {
          kind: "form",
          id: "profile",
          title: "Company details",
          description:
            "We pre-filled what we could from public records. Review everything and fix anything that looks wrong.",
          submitLabel: "Save and continue",
          fields: profileFormFields(entity),
        },
        {
          kind: "summary",
          id: "assist",
          headline: "What we checked",
          bullets: [
            "Basic ownership and sanctions checks are running in the background.",
            "Concentration and limits are checked against program rules.",
          ],
          footnote: "If you change key fields, we may ask you to confirm again.",
        },
      ];
    case 3:
      return [documentItems(entity, friction)];
    case 4:
      return [relationshipBlock(entity, friction)];
    case 5:
      return [riskBlock(entity, friction)];
    case 6:
      return [productBlock(entity, selectedProductId)];
    case 7: {
      const name = entityDisplayName[entity];
      return [
        {
          kind: "summary",
          id: "sum",
          headline: "Ready for approval",
          bullets: [
            `${name} — ${entity === "buyer" ? "Payables financing" : entity === "supplier" ? "Invoice discounting" : "Participation funding"}`,
            friction.missingDocument
              ? "One or more documents still need attention."
              : "Documents look complete for this review.",
            friction.incompleteRelationship
              ? "A partner link still needs to be confirmed."
              : "Partner links are in place.",
            friction.riskFlag
              ? "Risk: conditional — you may add conditions in your decision."
              : "Risk: within normal range for this product.",
          ],
          footnote: "This is a summary for approvers — live credit data connects separately.",
        },
        {
          kind: "card",
          id: "miss",
          title: "Open items",
          body: friction.missingDocument
            ? "We’re still waiting on a required file or fix before funding can go live."
            : "No blocking issues in this draft.",
          meta: friction.riskFlag ? ["Extra review: payment patterns"] : ["No extra hold"],
        },
        {
          kind: "approval",
          id: "appr",
          title: "Decision",
          context: `Review ${name} for this program. Eligibility is ${
            friction.riskFlag ? "conditional — approve with any conditions you need" : "clear to proceed"
          }.`,
          risk: friction.riskFlag ? "medium" : "low",
          expiresAt: "2026-04-17T18:00:00.000Z",
          actions: {
            approve: "Approve",
            reject: "Reject",
            requestChanges: "Request changes",
          },
        },
      ];
    }
    case 8:
      return [
        {
          kind: "completion",
          id: "done",
          title: "You’re set up",
          badge: "Active",
          body: `${entityDisplayName[entity]} is live on ATLAZ. You can start funding and transactions from your workspace.`,
          nextActions: [
            "Start a draw or assign receivables from the funding area",
            "Invite partners who still need to finish their setup",
            "Turn on alerts for risk and covenants if you use them",
          ],
        },
        {
          kind: "status_panel",
          id: "st_done",
          title: "Summary",
          subtitle: "Onboarding",
          metrics: [
            { label: "Entity", value: entityDisplayName[entity].slice(0, 18) + "…", trend: "neutral" },
            { label: "Product", value: entity === "buyer" ? "Payable" : entity === "supplier" ? "Discounting" : "Participation", trend: "up" },
            { label: "Readiness", value: "clear", trend: "neutral" },
          ],
        },
      ];
    default: {
      const _s: never = stage;
      return _s;
    }
  }
}
