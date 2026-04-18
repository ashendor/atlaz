import type { A2UIBlock } from "@/lib/a2ui/schema";
import { PROGRAMME_LAUNCHER_CARDS } from "@/lib/programmes/catalog";
import type { AuthPanelView, InvoiceRow } from "@/types/workspace";

/** Right-rail A2UI: sign in (default unauthenticated workspace). */
export function buildLoginBlocks(): A2UIBlock[] {
  return [
    {
      kind: "workspace_auth",
      id: "auth-login",
      variant: "login",
      title: "Sign in",
      subtitle: "Use your work email. You stay in this workspace.",
    },
  ];
}

export function buildSignupBlocks(): A2UIBlock[] {
  return [
    {
      kind: "workspace_auth",
      id: "auth-signup",
      variant: "signup",
      title: "Create your account",
      subtitle: "A few details — then choose how you want to work with ATLAZ.",
    },
  ];
}

export function buildForgotBlocks(): A2UIBlock[] {
  return [
    {
      kind: "workspace_auth",
      id: "auth-forgot",
      variant: "forgot",
      title: "Reset password",
      subtitle: "We’ll email you a link to set a new password.",
    },
  ];
}

export function buildVerifyPendingBlocks(email: string): A2UIBlock[] {
  return [
    {
      kind: "workspace_auth",
      id: "auth-verify",
      variant: "verify_pending",
      title: "Check your inbox",
      subtitle: "Confirm your email to continue. This tab can stay open.",
      emailMasked: email,
    },
  ];
}

/** Role selection — uses existing `entity_selector` block kind. */
export function buildRoleSelectionBlocks(): A2UIBlock[] {
  return [
    {
      kind: "entity_selector",
      id: "role-onboarding",
      title: "Who are you onboarding?",
      description: "Pick one. You can add more programs later.",
      options: [
        {
          id: "supplier",
          label: "Supplier",
          description: "Sell to buyers and access funding against invoices.",
          badge: "Invoice discounting",
        },
        {
          id: "buyer",
          label: "Buyer",
          description: "Coordinate programs and counterparties.",
        },
        {
          id: "funder",
          label: "Funder",
          description: "Review packets and facility fit.",
        },
      ],
    },
  ];
}

export function buildBuyerFunderPlaceholderBlocks(
  entity: "buyer" | "funder",
): A2UIBlock[] {
  return [
    {
      kind: "workspace_notice",
      id: "bf-placeholder",
      tone: "info",
      title: `${entity === "buyer" ? "Buyer" : "Funder"} onboarding`,
      body: "This path is connected next. Your workspace state is saved — we’ll notify you when actions are available here.",
    },
  ];
}

export function buildOnboardingCompleteBlocks(): A2UIBlock[] {
  return [
    {
      kind: "workspace_notice",
      id: "onboarding-done",
      tone: "success",
      title: "Your organisation is active",
      body: "You can open programmes from the launcher when you are ready — no need to leave this workspace.",
    },
  ];
}

/** Programme Launcher — capability cards inside the right rail (not a separate dashboard). */
export function buildProgrammeLauncherBlocks(): A2UIBlock[] {
  return [
    {
      kind: "product_cards",
      id: "programme-launcher",
      title: "Programmes",
      description:
        "Choose what to work on. Only one programme stays in focus at a time — you can switch later.",
      products: PROGRAMME_LAUNCHER_CARDS.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        tag: p.tag,
        eligible: p.available,
      })),
    },
  ];
}

/** eInvoicing execution — readiness, form, and list (A2UI-first). */
export function buildEinvoicingWorkspaceBlocks(input: {
  invoices: InvoiceRow[];
  actingRole: "supplier" | "buyer";
  canSwitchRole: boolean;
  readinessWarnings: string[];
}): A2UIBlock[] {
  const blocks: A2UIBlock[] = [];

  if (input.readinessWarnings.length > 0) {
    blocks.push({
      kind: "workspace_notice",
      id: "einvoicing-readiness",
      tone: "warning",
      title: "Before you continue",
      body: input.readinessWarnings.join(" "),
    });
  } else {
    blocks.push({
      kind: "workspace_notice",
      id: "einvoicing-ready",
      tone: "success",
      title: "Ready to issue invoices",
      body:
        input.actingRole === "supplier"
          ? "You are operating as a supplier. Create an invoice and send it to your buyer."
          : "You are operating as a buyer. Record and manage invoices from your suppliers.",
    });
  }

  blocks.push({
    kind: "form",
    id: "einvoicing_invoice_form",
    title: "New invoice",
    description: input.canSwitchRole
      ? `Acting as ${input.actingRole === "supplier" ? "supplier (issuer)" : "buyer (receiver)"}. Switch context in the workspace header if needed.`
      : undefined,
    interactive: true,
    submitLabel: "Save draft",
    fields: [
      {
        id: "invoice_number",
        label: "Invoice number",
        type: "text",
        placeholder: "INV-0001",
      },
      { id: "invoice_date", label: "Invoice date", type: "date" },
      { id: "due_date", label: "Due date", type: "date" },
      { id: "currency", label: "Currency", type: "text", value: "USD" },
      { id: "amount", label: "Amount (excl. tax)", type: "number" },
      { id: "tax_amount", label: "Tax amount", type: "number" },
      { id: "total_amount", label: "Total", type: "number" },
    ],
  });

  const rows = input.invoices.map((inv) => [
    inv.invoice_number,
    inv.invoice_date,
    inv.status,
    String(inv.total_amount),
  ]);

  blocks.push({
    kind: "table",
    id: "einvoicing-invoice-table",
    title: "Your invoices",
    columns: ["Number", "Date", "Status", "Total"],
    rows: rows.length ? rows : [["—", "—", "No invoices yet", "—"]],
  });

  blocks.push({
    kind: "workspace_notice",
    id: "einvoicing-back-hint",
    tone: "info",
    title: "Switch programme",
    body: "Return to the launcher to pick a different programme — you stay in the same workspace.",
  });

  blocks.push({
    kind: "form",
    id: "back_to_launcher",
    title: "Navigation",
    description: undefined,
    interactive: true,
    submitLabel: "Back to programmes",
    fields: [],
  });

  return blocks;
}

export function authBlocksForView(view: AuthPanelView): A2UIBlock[] {
  switch (view) {
    case "login":
      return buildLoginBlocks();
    case "signup":
      return buildSignupBlocks();
    case "forgot":
      return buildForgotBlocks();
    default:
      return buildLoginBlocks();
  }
}
