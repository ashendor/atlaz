/**
 * When the model is unavailable or fails validation, we still return a consistent envelope
 * using the same A2UI builders as the legacy shell — not “fake” data paths; DB snapshot is real.
 */

import {
  authBlocksForView,
  buildBuyerFunderPlaceholderBlocks,
  buildEinvoicingWorkspaceBlocks,
  buildOnboardingCompleteBlocks,
  buildProgrammeLauncherBlocks,
  buildRoleSelectionBlocks,
} from "@/lib/a2ui/workspace-a2ui";
import type { AuthPanelView } from "@/types/workspace";
import type { AgentCommentaryMessage, AgentTurnResponse } from "@/lib/agents/types";
import type { WorkspaceAgentSnapshot } from "@/lib/agents/types";
import {
  agentCommentary,
  primaryCenterLine,
  withRightPanelGuidance,
} from "@/lib/agents/commentary";
import {
  canSwitchEinvoicingRole,
  resolveEinvoicingActingRole,
} from "@/lib/einvoicing/acting-role";

function finalizeTurn(
  input: Omit<AgentTurnResponse, "centerMessage" | "commentary"> & {
    commentary: AgentCommentaryMessage[];
  },
): AgentTurnResponse {
  const commentary = input.commentary;
  return {
    ...input,
    commentary,
    centerMessage: primaryCenterLine(commentary),
  };
}

export function buildDeterministicAgentTurn(input: {
  snapshot: WorkspaceAgentSnapshot;
  authPanel?: AuthPanelView;
  /** When this deterministic turn replaces a failed LLM structured output. */
  fallbackReason?: string;
  /** Chat input while signed out — deterministic response only (no LLM). */
  userMessage?: string;
}): AgentTurnResponse {
  const { snapshot, authPanel = "login", fallbackReason, userMessage } = input;
  const metaBase = {
    specialist: "workspace" as const,
    streamReady: true as const,
    ...(fallbackReason ? { fallbackReason } : {}),
  };

  if (!snapshot.authenticated) {
    const commentary: AgentCommentaryMessage[] = [
      agentCommentary({
        id: "det:access:welcome",
        type: "guidance",
        content:
          "Welcome to ATLAZ. One workspace for programmes and coordination — sign in on the right when you are ready.",
        agent: "workspace",
        delivery: "agent",
      }),
      agentCommentary({
        id: "det:access:signedout",
        type: "system",
        content: "Authentication uses the secure panel on the right.",
        agent: "workspace",
        delivery: "agent",
      }),
      ...(userMessage?.trim()
        ? [
            agentCommentary({
              id: "det:access:chat",
              type: "system",
              content:
                "Messages are applied after sign-in — use the secure panel on the right to continue.",
              agent: "workspace",
              delivery: "agent",
            }),
          ]
        : []),
    ];
    return finalizeTurn({
      source: "unauthenticated",
      workspaceMode: "access",
      commentary,
      centerContextSummary: "Signed out",
      a2ui: authBlocksForView(authPanel),
      meta: { specialist: "workspace", streamReady: true, rightPanelAttention: true },
    });
  }

  const mode = snapshot.suggestedWorkspaceMode;

  if (mode === "onboarding" && snapshot.legacyMode === "authenticated_no_case") {
    const raw: AgentCommentaryMessage[] = [
      agentCommentary({
        type: "guidance",
        content: `Signed in as ${snapshot.email ?? "you"}. Choose how you work with partners — Supplier, Buyer, or Funder.`,
        agent: "onboarding",
        delivery: "agent",
      }),
      agentCommentary({
        type: "thinking",
        content: "Loading available roles for your organisation…",
        agent: "onboarding",
        delivery: "agent",
      }),
    ];
    const a2ui = buildRoleSelectionBlocks();
    const commentary = withRightPanelGuidance(raw, a2ui.length > 0, "onboarding");
    return finalizeTurn({
      source: "deterministic",
      workspaceMode: "onboarding",
      commentary,
      a2ui,
      meta: { ...metaBase, specialist: "onboarding", rightPanelAttention: a2ui.length > 0 },
    });
  }

  if (
    snapshot.workspaceCase?.status === "active" &&
    snapshot.workspaceCase.entity_type === "supplier" &&
    snapshot.workspaceCase.supplier_case_id
  ) {
    const commentary: AgentCommentaryMessage[] = [
      agentCommentary({
        type: "success",
        content: "Supplier onboarding is active — continue in the supplier workspace.",
        agent: "onboarding",
        delivery: "agent",
      }),
      agentCommentary({
        type: "guidance",
        content:
          "The supplier workspace will prompt you when documents or approvals are needed.",
        agent: "onboarding",
        delivery: "agent",
      }),
    ];
    return finalizeTurn({
      source: "deterministic",
      workspaceMode: "onboarding",
      commentary,
      a2ui: [],
      meta: { ...metaBase, specialist: "onboarding", rightPanelAttention: false },
    });
  }

  if (mode === "onboarding" && snapshot.workspaceCase?.entity_type === "buyer") {
    const a2ui = buildBuyerFunderPlaceholderBlocks("buyer");
    const raw: AgentCommentaryMessage[] = [
      agentCommentary({
        type: "guidance",
        content: "Your progress is saved as this path expands.",
        agent: "onboarding",
        delivery: "agent",
      }),
      agentCommentary({
        type: "thinking",
        content: "Preparing onboarding steps for buyer participation…",
        agent: "onboarding",
        delivery: "agent",
      }),
    ];
    const commentary = withRightPanelGuidance(raw, a2ui.length > 0, "onboarding");
    return finalizeTurn({
      source: "deterministic",
      workspaceMode: "onboarding",
      commentary,
      a2ui,
      meta: { ...metaBase, specialist: "onboarding", rightPanelAttention: a2ui.length > 0 },
    });
  }

  if (mode === "onboarding" && snapshot.workspaceCase?.entity_type === "funder") {
    const a2ui = buildBuyerFunderPlaceholderBlocks("funder");
    const raw: AgentCommentaryMessage[] = [
      agentCommentary({
        type: "guidance",
        content: "Your progress is saved as this path expands.",
        agent: "onboarding",
        delivery: "agent",
      }),
      agentCommentary({
        type: "thinking",
        content: "Preparing onboarding steps for funder participation…",
        agent: "onboarding",
        delivery: "agent",
      }),
    ];
    const commentary = withRightPanelGuidance(raw, a2ui.length > 0, "onboarding");
    return finalizeTurn({
      source: "deterministic",
      workspaceMode: "onboarding",
      commentary,
      a2ui,
      meta: { ...metaBase, specialist: "onboarding", rightPanelAttention: a2ui.length > 0 },
    });
  }

  if (mode === "activation") {
    const a2ui = [...buildOnboardingCompleteBlocks()];
    const raw: AgentCommentaryMessage[] = [
      agentCommentary({
        type: "thinking",
        content: "Checking your organisation and participation status…",
        agent: "programme",
        delivery: "agent",
      }),
      agentCommentary({
        type: "success",
        content: "Activation is in progress — programmes unlock when participation is active.",
        agent: "programme",
        delivery: "agent",
      }),
    ];
    const commentary = withRightPanelGuidance(raw, a2ui.length > 0, "programme");
    return finalizeTurn({
      source: "deterministic",
      workspaceMode: "activation",
      commentary,
      a2ui,
      meta: { ...metaBase, specialist: "programme", rightPanelAttention: a2ui.length > 0 },
    });
  }

  if (mode === "programme_launcher") {
    const a2ui = [...buildOnboardingCompleteBlocks(), ...buildProgrammeLauncherBlocks()];
    const org = snapshot.organisation?.legal_name?.trim();
    const raw: AgentCommentaryMessage[] = [
      agentCommentary({
        type: "success",
        content: org
          ? `${org} — onboarding is complete. You can choose a programme to work in.`
          : "Your organisation is active — choose a programme to work in.",
        agent: "programme",
        delivery: "agent",
      }),
      agentCommentary({
        type: "thinking",
        content: "Loading available programmes…",
        agent: "programme",
        delivery: "agent",
      }),
    ];
    const commentary = withRightPanelGuidance(raw, a2ui.length > 0, "programme");
    return finalizeTurn({
      source: "deterministic",
      workspaceMode: "programme_launcher",
      commentary,
      a2ui,
      meta: { ...metaBase, specialist: "programme", rightPanelAttention: a2ui.length > 0 },
    });
  }

  if (mode === "einvoicing" && snapshot.profile) {
    const acting = resolveEinvoicingActingRole(snapshot.profile, snapshot.participations);
    const warnings: string[] = [];
    const hasRole = snapshot.participations.some(
      (p) => p.role_type === acting && p.status === "active",
    );
    if (!hasRole) {
      warnings.push(
        `Activate your ${acting} participation to issue or receive invoices in that role.`,
      );
    }
    if (snapshot.counterpartyCount === 0) {
      warnings.push(
        "You do not have a linked counterparty yet — you can still save drafts.",
      );
    }
    const a2ui = buildEinvoicingWorkspaceBlocks({
      invoices: snapshot.invoices,
      actingRole: acting,
      canSwitchRole: canSwitchEinvoicingRole(snapshot.participations),
      readinessWarnings: warnings,
    });
    const raw: AgentCommentaryMessage[] = [
      agentCommentary({
        type: "guidance",
        content: "Create and track electronic invoices — actions are on the right.",
        agent: "programme",
        delivery: "agent",
      }),
      agentCommentary({
        type: "thinking",
        content: "Checking invoices and participation readiness…",
        agent: "programme",
        delivery: "agent",
      }),
    ];
    const commentary = withRightPanelGuidance(raw, a2ui.length > 0, "programme");
    return finalizeTurn({
      source: "deterministic",
      workspaceMode: "einvoicing",
      commentary,
      a2ui,
      topBar: {
        entityName: "eInvoicing",
        programType: "eInvoicing",
        progressPercent: snapshot.workspaceCase?.progress_percent,
      },
      meta: { ...metaBase, specialist: "programme", rightPanelAttention: a2ui.length > 0 },
    });
  }

  const commentary: AgentCommentaryMessage[] = [
    agentCommentary({
      type: "thinking",
      content: "Resolving workspace state from your account…",
      agent: "workspace",
      delivery: "agent",
    }),
  ];
  return finalizeTurn({
    source: "deterministic",
    workspaceMode: "onboarding",
    commentary,
    meta: metaBase,
  });
}
