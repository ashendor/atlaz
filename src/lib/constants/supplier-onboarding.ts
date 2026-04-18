/** Countries allowed for first-pass invoice discounting onboarding (ISO 3166-1 alpha-2). */
export const ALLOWED_SUPPLIER_COUNTRIES = new Set([
  "US",
  "GB",
  "DE",
  "FR",
  "NL",
  "IE",
  "ES",
  "IT",
  "AE", // United Arab Emirates
]);

/** Minimum annual invoice volume (USD) for eligibility. */
export const MIN_ANNUAL_INVOICE_VOLUME_USD = 100_000;

/** Required document keys for supplier onboarding. */
export const REQUIRED_SUPPLIER_DOC_TYPES = ["incorporation", "financials"] as const;

export type RequiredSupplierDocType = (typeof REQUIRED_SUPPLIER_DOC_TYPES)[number];

export const PRODUCT_CODE_INVOICE_DISCOUNTING = "invoice_discounting";
