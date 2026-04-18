export type EntityType = "buyer" | "supplier" | "funder";

export type OnboardingStageId =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8;

/** Synthetic friction for a realistic command-center feel */
export type OnboardingFriction = {
  /** e.g. incorporation PDF not yet matched */
  missingDocument: boolean;
  /** e.g. velocity anomaly */
  riskFlag: boolean;
  /** e.g. buyer↔funder link not attested */
  incompleteRelationship: boolean;
};
