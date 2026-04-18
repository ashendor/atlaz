/**
 * Narrow view for the Programme specialist — launcher + eInvoicing execution.
 */

import type { WorkspaceAgentSnapshot } from "@/lib/agents/types";

export type ProgrammeAgentContextSlice = Pick<
  WorkspaceAgentSnapshot,
  | "suggestedWorkspaceMode"
  | "macroState"
  | "organisation"
  | "participations"
  | "activeProgramme"
  | "invoices"
  | "invoiceSummary"
  | "counterpartyCount"
  | "einvoicingActingRole"
>;

export function buildProgrammeContextSlice(
  snapshot: WorkspaceAgentSnapshot,
): ProgrammeAgentContextSlice {
  return {
    suggestedWorkspaceMode: snapshot.suggestedWorkspaceMode,
    macroState: snapshot.macroState,
    organisation: snapshot.organisation,
    participations: snapshot.participations,
    activeProgramme: snapshot.activeProgramme,
    invoices: snapshot.invoices,
    invoiceSummary: snapshot.invoiceSummary,
    counterpartyCount: snapshot.counterpartyCount,
    einvoicingActingRole: snapshot.einvoicingActingRole,
  };
}
