/**
 * JSON-driven A2UI block contracts (`type` discriminator).
 * Agent responses should validate against these shapes before render.
 */

export type FieldType = "text" | "number" | "select" | "date" | "textarea";

export interface DynamicField {
  id: string;
  label: string;
  type: FieldType;
  value?: string | number;
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

export interface FormBlock {
  type: "form";
  id: string;
  title: string;
  description?: string;
  fields: DynamicField[];
  submitLabel?: string;
}

export type ChecklistItemStatus =
  | "pending"
  | "complete"
  | "error"
  | "in_review";

export interface DocumentChecklistBlock {
  type: "document_checklist";
  id: string;
  title: string;
  subtitle?: string;
  items: {
    id: string;
    label: string;
    status: ChecklistItemStatus;
    required?: boolean;
    detail?: string;
  }[];
  primaryActionLabel?: string;
}

export interface UploadPanelBlock {
  type: "upload_panel";
  id: string;
  title: string;
  hint?: string;
  accept?: string;
  primaryActionLabel?: string;
}

export interface RelationshipCardBlock {
  type: "relationship_card";
  id: string;
  title: string;
  subtitle?: string;
  nodes: { id: string; label: string; role: string }[];
  edges?: {
    from: string;
    to: string;
    label?: string;
    status?: "linked" | "pending" | "blocked";
  }[];
}

export interface RiskSummaryBlock {
  type: "risk_summary";
  id: string;
  title: string;
  scoreLabel?: string;
  scoreValue?: string;
  metrics: { label: string; value: string; hint?: string }[];
}

export type EligibilityStatus = "eligible" | "conditional" | "blocked";

export interface EligibilityBlock {
  type: "eligibility";
  id: string;
  title: string;
  status: EligibilityStatus;
  summary?: string;
  bullets?: string[];
}

export type ApprovalRisk = "low" | "medium" | "high";

export interface ApprovalBlock {
  type: "approval";
  id: string;
  title: string;
  context: string;
  riskLevel?: ApprovalRisk;
  expiresAt?: string;
  actions: {
    approve: string;
    reject: string;
    requestChanges?: string;
  };
}

export interface SuccessSummaryBlock {
  type: "success_summary";
  id: string;
  title: string;
  body: string;
  badge?: string;
  nextSteps?: string[];
}

export type DynamicBlock =
  | FormBlock
  | DocumentChecklistBlock
  | UploadPanelBlock
  | RelationshipCardBlock
  | RiskSummaryBlock
  | EligibilityBlock
  | ApprovalBlock
  | SuccessSummaryBlock;
