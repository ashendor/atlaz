/**
 * Programme launcher + enrolment.
 */

import { tool } from "@openai/agents";
import { z } from "zod";
import {
  getActiveProgrammeEnrolment,
  setActiveProgramme,
} from "@/lib/db/organisations";
import { PROGRAMME_LAUNCHER_CARDS } from "@/lib/programmes/catalog";
import type { ParticipationRoleType, ProgrammeType } from "@/types/workspace";
import type { WorkspaceAgentRunContext } from "@/lib/agents/types";

function wctx(
  runContext: { context: unknown } | undefined,
): WorkspaceAgentRunContext {
  if (!runContext) {
    throw new Error("missing_run_context");
  }
  return runContext.context as WorkspaceAgentRunContext;
}

export const getAvailableProgrammesTool = tool({
  name: "get_available_programmes",
  description: "List programme cards with availability flags for the launcher.",
  parameters: z.object({}),
  strict: true,
  execute: async () => {
    return JSON.stringify({ programmes: PROGRAMME_LAUNCHER_CARDS });
  },
});

export const enrolInProgrammeIfNeededTool = tool({
  name: "enrol_in_programme_if_needed",
  description:
    "Set the active programme for the organisation (pauses any other active enrolment).",
  parameters: z.object({
    programmeType: z.enum([
      "einvoicing",
      "invoice_discounting",
      "payables_finance",
      "receivables_finance",
      "network",
    ]),
    roleType: z.enum(["buyer", "supplier", "funder"]),
  }),
  strict: true,
  execute: async (input, runContext) => {
    const c = wctx(runContext);
    const orgId = c.snapshot.organisation?.id;
    if (!orgId) {
      return JSON.stringify({ error: "no_organisation" });
    }
    const row = await setActiveProgramme(
      orgId,
      input.roleType as ParticipationRoleType,
      input.programmeType as ProgrammeType,
    );
    await c.refreshSnapshot();
    return JSON.stringify({ programmeEnrolment: row });
  },
});

export const getProgrammeStatusTool = tool({
  name: "get_programme_status",
  description: "Return the active programme enrolment row if any.",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    const orgId = wctx(runContext).snapshot.organisation?.id;
    if (!orgId) {
      return JSON.stringify({ activeProgramme: null });
    }
    const active = await getActiveProgrammeEnrolment(orgId);
    return JSON.stringify({ activeProgramme: active });
  },
});

export const getEinvoicingReadinessTool = tool({
  name: "get_einvoicing_readiness",
  description:
    "Summarise eInvoicing readiness: acting role, active participation for that role, counterparty count.",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    const s = wctx(runContext).snapshot;
    const acting = s.einvoicingActingRole;
    const hasRole = s.participations.some(
      (p) => p.role_type === acting && p.status === "active",
    );
    return JSON.stringify({
      actingRole: acting,
      participationActiveForRole: hasRole,
      counterpartyCount: s.counterpartyCount,
      warnings: [
        !hasRole
          ? `No active ${acting} participation — activate onboarding for that role first.`
          : null,
        s.counterpartyCount === 0
          ? "No linked counterparty yet — drafts are still allowed."
          : null,
      ].filter(Boolean),
    });
  },
});
