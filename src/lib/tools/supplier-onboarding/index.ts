/**
 * Server-side supplier onboarding tools — used by API routes and (later) MCP adapters.
 * Database access goes through `getSupabaseAdmin()`; keep service role off the client.
 */
export {
  activateCase,
  approveCase,
  computeInvoiceDiscountingEligibilityForCase,
  createSupplierCase,
  getSupplierCase,
  linkSupplierToBuyer,
  listAgentEvents,
  listAvailableBuyers,
  rejectCase,
  saveSupplierProfile,
  submitForApproval,
  uploadSupplierDocument,
  verifySupplierDocument,
} from "./case-tools";
