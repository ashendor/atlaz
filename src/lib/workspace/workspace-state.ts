/**
 * Single-workspace operating model (ATLAZ)
 * ---------------------------------------
 * The product is one persistent shell (`/workspace`). “Pages” are not the unit of navigation —
 * **workspace macro states** are: Access, Onboarding, Programme Launcher, Programme Execution.
 *
 * Resolution:
 * - `GET /api/workspace/bootstrap` returns `macroState`, organisation, participations,
 *   `activeProgramme` (programme_enrolments), and invoices when eInvoicing is active.
 * - `lib/workspace/resolve-workspace-state.ts` maps legacy `WorkspaceMode` + DB rows → `WorkspaceMacroState`.
 * - After supplier/buyer/funder onboarding completes, `organisation_participations` is synced
 *   so the same org can hold multiple roles over time.
 * - Programme Launcher uses A2UI `product_cards`; eInvoicing execution uses forms + table blocks
 *   in the right rail (`lib/a2ui/workspace-a2ui.ts`).
 *
 * Legacy invoice-discounting onboarding stays as **SupplierWorkspaceView** (programme execution
 * for that slice) until it is fully merged into the same A2UI-driven rail.
 */

export {};
