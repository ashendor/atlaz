/**
 * Actions emitted by interactive A2UI blocks (onboarding workspace).
 */
export type A2UIUserAction =
  | { type: "select_entity"; entity: "buyer" | "supplier" | "funder" }
  | { type: "confirm_stage" }
  | {
      type: "approval_decision";
      decision: "approve" | "reject" | "request_changes";
    }
  | { type: "product_select"; productId: string }
  /** Supplier invoice discounting slice — real workspace (see `lib/tools/supplier-onboarding`). */
  | { type: "form_submit"; blockId: string; values: Record<string, string | number> }
  | { type: "document_upload"; docType: string; file: File }
  | { type: "run_eligibility" }
  | { type: "submit_approval" }
  | { type: "activate_case" }
  /** Workspace shell — A2UI right panel; handlers in `unified-workspace-app`. */
  | {
      type: "workspace_auth_submit";
      variant: "login" | "signup" | "forgot";
      values: Record<string, string>;
    }
  | {
      type: "workspace_auth_nav";
      target: "login" | "signup" | "forgot";
    };
