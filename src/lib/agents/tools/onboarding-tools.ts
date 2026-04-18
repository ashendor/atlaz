/**
 * Onboarding persistence — workspace cases + participation activation.
 */

import { tool } from "@openai/agents";
import { z } from "zod";
import {
  getActiveWorkspaceCase,
  updateWorkspaceCase,
} from "@/lib/db/workspace";
import { syncParticipationFromCompletedCase } from "@/lib/db/organisations";
import { createOnboardingCaseForUser } from "@/lib/workspace/create-onboarding-case";
import type { WorkspaceEntityType } from "@/types/workspace";
import type { WorkspaceAgentRunContext } from "@/lib/agents/types";

function wctx(
  runContext: { context: unknown } | undefined,
): WorkspaceAgentRunContext {
  if (!runContext) {
    throw new Error("missing_run_context");
  }
  return runContext.context as WorkspaceAgentRunContext;
}

export const getOrCreateOnboardingCaseTool = tool({
  name: "get_or_create_onboarding_case",
  description:
    "Get the active onboarding case, or create one for the given entity type if none exists.",
  parameters: z.object({
    entityType: z.enum(["buyer", "supplier", "funder"]).optional(),
  }),
  strict: true,
  execute: async (input, runContext) => {
    const c = wctx(runContext);
    const uid = c.authUserId;
    const existing = await getActiveWorkspaceCase(uid);
    if (existing) {
      return JSON.stringify({ workspaceCase: existing, created: false });
    }
    if (!input.entityType) {
      return JSON.stringify({
        error: "entityType_required",
        message: "No active case — pass entityType to create one.",
      });
    }
    const created = await createOnboardingCaseForUser(uid, input.entityType);
    await c.refreshSnapshot();
    const row = c.snapshot.workspaceCase;
    return JSON.stringify({
      workspaceCaseId: created.workspaceCaseId,
      supplierCaseId: created.supplierCaseId ?? null,
      workspaceCase: row,
      created: true,
    });
  },
});

export const getOnboardingStatusTool = tool({
  name: "get_onboarding_status",
  description: "Return workspace onboarding case row and high-level progress.",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    const s = wctx(runContext).snapshot;
    return JSON.stringify({
      workspaceCase: s.workspaceCase,
      suggestedWorkspaceMode: s.suggestedWorkspaceMode,
    });
  },
});

export const setOnboardingRoleTool = tool({
  name: "set_onboarding_role",
  description:
    "Start onboarding for a participation type (creates workspace case). Fails if an active case already exists.",
  parameters: z.object({
    entityType: z.enum(["buyer", "supplier", "funder"]),
  }),
  strict: true,
  execute: async (input, runContext) => {
    const c = wctx(runContext);
    const uid = c.authUserId;
    const existing = await getActiveWorkspaceCase(uid);
    if (existing) {
      return JSON.stringify({
        error: "active_case_exists",
        workspaceCase: existing,
      });
    }
    const created = await createOnboardingCaseForUser(
      uid,
      input.entityType as WorkspaceEntityType,
    );
    await c.refreshSnapshot();
    return JSON.stringify({
      ok: true,
      workspaceCaseId: created.workspaceCaseId,
      supplierCaseId: created.supplierCaseId ?? null,
    });
  },
});

export const saveOnboardingStepDataTool = tool({
  name: "save_onboarding_step_data",
  description: "Update onboarding case stage and/or progress percent.",
  parameters: z.object({
    caseId: z.string(),
    currentStage: z.string().optional(),
    progressPercent: z.number().int().min(0).max(100).optional(),
  }),
  strict: true,
  execute: async (input, runContext) => {
    await updateWorkspaceCase(input.caseId, {
      current_stage: input.currentStage,
      progress_percent: input.progressPercent,
    });
    await wctx(runContext).refreshSnapshot();
    return JSON.stringify({ ok: true });
  },
});

export const validateOnboardingCompletionTool = tool({
  name: "validate_onboarding_completion",
  description:
    "Check whether onboarding can be marked complete for the current case (heuristic: supplier linked case reaches active via sync; buyer/funder placeholder uses progress threshold).",
  parameters: z.object({}),
  strict: true,
  execute: async (_input, runContext) => {
    const c = wctx(runContext).snapshot.workspaceCase;
    if (!c) {
      return JSON.stringify({ complete: false, reasons: ["no_workspace_case"] });
    }
    if (c.status === "completed") {
      return JSON.stringify({ complete: true, reasons: ["already_completed"] });
    }
    if (c.entity_type === "supplier" && c.supplier_case_id) {
      return JSON.stringify({
        complete: false,
        reasons: ["supplier_case_must_reach_active_in_linked_flow"],
        hint: "Supplier onboarding completes when the linked supplier case is active; workspace row is synced automatically.",
      });
    }
    /** Buyer / funder: until dedicated flows exist, treat high progress as eligible for activation. */
    const pseudoComplete = (c.progress_percent ?? 0) >= 85;
    return JSON.stringify({
      complete: pseudoComplete,
      reasons: pseudoComplete
        ? ["progress_threshold_met_placeholder"]
        : ["need_more_onboarding_steps"],
      workspaceCase: c,
    });
  },
});

export const activateParticipationTool = tool({
  name: "activate_participation",
  description:
    "Activate organisation participation for the completed onboarding entity type (buyer/supplier/funder).",
  parameters: z.object({
    entityType: z.enum(["buyer", "supplier", "funder"]),
  }),
  strict: true,
  execute: async (input, runContext) => {
    const c = wctx(runContext);
    const orgId = c.snapshot.organisation?.id;
    if (!orgId) {
      return JSON.stringify({ error: "no_organisation" });
    }
    await syncParticipationFromCompletedCase(
      c.authUserId,
      orgId,
      input.entityType as WorkspaceEntityType,
    );
    await c.refreshSnapshot();
    return JSON.stringify({ ok: true });
  },
});
