import type { A2UIBlock } from "@/lib/a2ui/schema";
import type { SupplierCaseFull } from "@/types/supplier-onboarding";
import { REQUIRED_SUPPLIER_DOC_TYPES } from "@/lib/constants/supplier-onboarding";

const DOC_LABELS: Record<string, string> = {
  incorporation: "Certificate of incorporation",
  financials: "Annual financial statements",
};

function docItemStatus(
  documents: SupplierCaseFull["documents"],
  docType: string,
): "missing" | "uploaded" | "pending_review" | "flagged" {
  const d = documents.find((x) => x.doc_type === docType);
  if (!d) return "missing";
  if (d.status === "verified") return "uploaded";
  if (d.status === "rejected") return "flagged";
  return "pending_review";
}

/**
 * Builds the right-rail A2UI document from persisted case state (JSON-driven action surface).
 * Parsed and rendered by `DynamicUIRenderer` + `parseA2UIPayload`.
 */
export function buildSupplierCaseA2UI(
  full: SupplierCaseFull,
  buyers: { id: string; legal_name: string }[],
): A2UIBlock[] {
  const { case: c, supplier, buyer, documents, eligibility } = full;

  switch (c.stage) {
    case "profile":
      return [
        {
          kind: "form",
          id: "supplier_profile",
          title: "Company details",
          description:
            "Tell us about your business. We use this for eligibility and compliance checks.",
          interactive: true,
          submitLabel: "Save and continue",
          fields: [
            {
              id: "legal_name",
              label: "Legal name",
              type: "text",
              value: supplier.legal_name || "",
              placeholder: "Registered company name",
            },
            {
              id: "country",
              label: "Country (ISO code)",
              type: "text",
              value: supplier.country || "",
              placeholder: "e.g. US",
            },
            {
              id: "lei",
              label: "LEI (optional)",
              type: "text",
              value: supplier.lei || "",
            },
            {
              id: "tax_id",
              label: "Tax ID (optional)",
              type: "text",
              value: supplier.tax_id || "",
            },
            {
              id: "annual_invoice_volume_usd",
              label: "Annual invoice volume (USD)",
              type: "number",
              value: supplier.annual_invoice_volume_usd ?? "",
            },
          ],
        },
      ];

    case "documents":
      return [
        {
          kind: "document_collection",
          id: "supplier_docs",
          title: "Documents we need",
          subtitle: "Upload each file, then we verify it for this program.",
          uploadHint: "PDF or clear scans work best.",
          uploadable: true,
          primaryActionLabel: "Refresh status",
          items: REQUIRED_SUPPLIER_DOC_TYPES.map((dt) => {
            const st = docItemStatus(documents, dt);
            const uploaded = documents.find((x) => x.doc_type === dt);
            let detail: string | undefined;
            if (st === "missing") detail = "Not uploaded yet";
            else if (uploaded?.file_name) detail = uploaded.file_name;
            return {
              id: dt,
              label: DOC_LABELS[dt] ?? dt,
              required: true,
              status: st,
              detail,
            };
          }),
        },
      ];

    case "buyer_link":
      if (buyers.length === 0) {
        return [
          {
            kind: "card",
            id: "buyer_blocker",
            title: "No buyers available yet",
            body: "Approved buyers must exist in the program before you can link one. Contact your administrator or try again later.",
          },
        ];
      }
      return [
        {
          kind: "summary",
          id: "buyer_hint",
          headline: "Link your buyer",
          bullets: [
            "Invoice discounting ties your receivables to an approved buyer.",
            "Choose the buyer you trade with on this program.",
          ],
        },
        {
          kind: "form",
          id: "buyer_link_form",
          title: "Select buyer",
          description: "Pick the anchor buyer for this facility.",
          interactive: true,
          submitLabel: "Save buyer link",
          fields: [
            {
              id: "buyer_entity_id",
              label: "Buyer",
              type: "select",
              value: c.buyer_entity_id ?? "",
              options: buyers.map((b) => b.legal_name),
              optionValues: buyers.map((b) => b.id),
            },
          ],
        },
      ];

    case "eligibility": {
      const issues =
        eligibility?.status === "not_eligible"
          ? (eligibility.blockers ?? []).map((t) => ({
              severity: "warning" as const,
              text: t,
            }))
          : [
              {
                severity: "info" as const,
                text: "We’ll check country, volume, documents, and buyer link.",
              },
            ];
      return [
        {
          kind: "risk_eligibility",
          id: "inv_discount_elig",
          title: "Invoice discounting eligibility",
          scoreLabel: "Assessment",
          scoreValue: eligibility?.status === "eligible" ? "Pass" : eligibility?.status === "not_eligible" ? "Review" : "—",
          eligibility:
            eligibility?.status === "eligible"
              ? "eligible"
              : eligibility?.status === "not_eligible"
                ? "blocked"
                : "pending",
          summary:
            "Run the check when your documents are verified and a buyer is linked.",
          issues,
        },
      ];
    }

    case "review_submit":
      return [
        {
          kind: "summary",
          id: "review_sum",
          headline: "Review and submit",
          bullets: (eligibility?.reasons ?? []).length
            ? eligibility!.reasons
            : ["Eligibility checks passed."],
          footnote: "Submit sends this case to an approver.",
        },
        {
          kind: "form",
          id: "submit_approval_form",
          title: "Submit for approval",
          description: "Confirm you’re ready for a decision.",
          interactive: true,
          submitLabel: "Submit for approval",
          fields: [
            {
              id: "confirm",
              label: "Type YES to confirm",
              type: "text",
              placeholder: "YES",
            },
          ],
        },
      ];

    case "approval_pending":
      if (c.approval_status === "approved") {
        return [
          {
            kind: "card",
            id: "activation_gate",
            title: "Approved",
            body: "Your case is approved. Activate it to finish onboarding and enable the program.",
          },
          {
            kind: "form",
            id: "activate_form",
            title: "Activation",
            description: "Complete setup for this supplier.",
            interactive: true,
            submitLabel: "Activate program access",
            fields: [],
          },
        ];
      }
      return [
        {
          kind: "approval",
          id: "internal_approval",
          title: "Approval",
          context:
            "Review this supplier onboarding case for invoice discounting. Approve or reject based on policy.",
          risk: "low",
          expiresAt: new Date(
            new Date(c.updated_at).getTime() + 7 * 24 * 60 * 60 * 1000,
          ).toISOString(),
          actions: {
            approve: "Approve",
            reject: "Reject",
            requestChanges: "Request changes",
          },
        },
      ];

    case "active":
      return [
        {
          kind: "completion",
          id: "done",
          title: "You’re live",
          badge: "Active",
          body: `${supplier.legal_name} is active for invoice discounting. You can fund eligible receivables from your program workspace.`,
          nextActions: [
            "Upload invoices for discounting when ready",
            "Invite your finance team to monitor limits",
          ],
        },
      ];

    case "rejected":
      return [
        {
          kind: "card",
          id: "rejected",
          title: "Case not approved",
          body:
            c.approval_notes ||
            "This onboarding case was rejected. Contact support to discuss next steps.",
        },
      ];

    default:
      return [
        {
          kind: "card",
          id: "unknown_stage",
          title: "Unsupported stage",
          body: `Current stage: ${String(c.stage)}. Refresh the page or contact support.`,
        },
      ];
  }
}

/**
 * Whether the right rail should expand (user action needed).
 * Mirrors onboarding `onboardingNeedsUserAction` for supplier blocks.
 */
export function supplierNeedsUserAction(blocks: A2UIBlock[]): boolean {
  if (!blocks.length) return false;
  return blocks.some((b) => {
    switch (b.kind) {
      case "form":
        return Boolean(b.interactive);
      case "document_collection":
        return Boolean(b.uploadable);
      case "approval":
        return true;
      case "risk_eligibility":
        return true;
      default:
        return false;
    }
  });
}
