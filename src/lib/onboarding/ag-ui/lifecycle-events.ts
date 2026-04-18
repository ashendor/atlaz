import type { EntityType } from "@/lib/onboarding/types";

/**
 * Wire-level onboarding lifecycle events. In production, map AG-UI CUSTOM /
 * domain events into this shape (or consume them directly in the reducer bridge).
 */
export type OnboardingLifecycleKind =
  | "onboarding_started"
  | "entity_type_selected"
  | "form_requested"
  | "form_submitted"
  | "document_uploaded"
  | "document_verification_started"
  | "document_verified"
  | "document_rejected"
  | "relationship_linked"
  | "risk_analysis_started"
  | "risk_flag_detected"
  | "eligibility_computed"
  | "approval_requested"
  | "approval_completed"
  | "onboarding_completed";

export type OnboardingLifecycleEvent =
  | { kind: "onboarding_started"; correlationId: string }
  | { kind: "entity_type_selected"; entity: EntityType; correlationId: string }
  | { kind: "form_requested"; entity: EntityType; correlationId: string }
  | { kind: "form_submitted"; entity: EntityType; correlationId: string }
  | {
      kind: "document_uploaded";
      documentId: string;
      label: string;
      correlationId: string;
    }
  | { kind: "document_verification_started"; documentId: string; correlationId: string }
  | { kind: "document_verified"; documentId: string; correlationId: string }
  | {
      kind: "document_rejected";
      documentId: string;
      reason: string;
      correlationId: string;
    }
  | {
      kind: "relationship_linked";
      fromId: string;
      toId: string;
      correlationId: string;
    }
  | { kind: "risk_analysis_started"; correlationId: string }
  | {
      kind: "risk_flag_detected";
      code: string;
      detail: string;
      correlationId: string;
    }
  | {
      kind: "eligibility_computed";
      status: "eligible" | "conditional" | "blocked";
      correlationId: string;
    }
  | { kind: "approval_requested"; correlationId: string }
  | {
      kind: "approval_completed";
      decision: "approved" | "rejected" | "changes_requested";
      correlationId: string;
    }
  | { kind: "onboarding_completed"; entityLabel: string; correlationId: string };
