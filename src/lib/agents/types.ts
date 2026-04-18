/**
 * ATLAZ agent runtime types — shared by runner, API, and workspace UI.
 *
 * Why three agents (Workspace / Onboarding / Programme):
 * - Separation of concerns: orchestration vs journey-specific vs post-activation programmes.
 * - Smaller prompts and tool surfaces per specialist → more reliable tool use.
 * - Handoffs let the Workspace agent delegate without mixing onboarding rules with eInvoicing rules.
 */

import type { A2UIBlock } from "@/lib/a2ui/schema";
import type {
  InvoiceRow,
  OrganisationParticipationRow,
  OrganisationRow,
  ProgrammeEnrolmentRow,
  UserProfileRow,
  WorkspaceMode,
  WorkspaceOnboardingCaseRow,
} from "@/types/workspace";
import type { WorkspaceMacroState } from "@/types/workspace";

/** Normalized modes returned to the client — drives center copy + right A2UI selection. */
export type AgentWorkspaceMode =
  | "access"
  | "onboarding"
  | "activation"
  | "programme_launcher"
  | "einvoicing";

/**
 * Where this turn came from — use for debugging and analytics.
 * - llm: OpenAI Agents run produced structured output
 * - deterministic: server builders (DB snapshot), including LLM parse/exception fallback
 * - unauthenticated: guest access surface (no model)
 */
export type AgentTurnSource = "llm" | "deterministic" | "unauthenticated";

export type AgentTopBarHint = {
  entityName?: string;
  programType?: string;
  onboardingStage?: string;
  progressPercent?: number;
};

/** Which agent produced a commentary line — generic across Workspace / Onboarding / Programme runtimes. */
export type AgentId = "workspace" | "onboarding" | "programme";

/** @deprecated Use AgentId — kept for older API payloads */
export type AgentCommentarySource = AgentId | "system";

/**
 * Structured commentary for the center panel — rendered purely from this shape (no client-side inference).
 */
export type CommentaryMessageType =
  | "thinking"
  | "system"
  | "guidance"
  | "action_prompt"
  | "success"
  | "error";

/**
 * One line in the center commentary stream — always from server agent runtime or controlled fallback.
 */
export type AgentCommentaryMessage = {
  id: string;
  agent: AgentId;
  type: CommentaryMessageType;
  content: string;
  /** ISO 8601 — set by server when emitting the line */
  timestamp: string;
  metadata?: Record<string, unknown>;
  /** `agent` = model or deterministic builders; `fallback` = timeout / connectivity safety copy only. */
  delivery: "agent" | "fallback";
};

/** Center panel stream entry — user lines are echoed client-side; agent lines come from the API. */
export type CenterStreamEntry =
  | { kind: "user"; id: string; content: string }
  | { kind: "agent"; message: AgentCommentaryMessage };

/**
 * One agent turn — always validated / serialized before leaving the server.
 * Raw model text is never passed through; see runner + serializers.
 */
export type AgentTurnResponse = {
  source: AgentTurnSource;
  workspaceMode: AgentWorkspaceMode;
  /** Typed commentary stream; canonical source for center panel copy. */
  commentary: AgentCommentaryMessage[];
  /** Short headline — mirrors primary guidance for compatibility; always derived on server when omitted by model. */
  centerMessage: string;
  centerContextSummary?: string;
  a2ui?: A2UIBlock[];
  topBar?: AgentTopBarHint;
  roleContextHint?: string;
  nextAction?: { label: string; kind: string };
  meta?: {
    /** Specialist that produced the turn (for analytics only — not shown to users). */
    specialist?: "workspace" | "onboarding" | "programme";
    /** When source is deterministic after an LLM attempt failed. */
    fallbackReason?: string;
    /** Future: AG-UI / SSE can stream partial turns using the same envelope. */
    streamReady?: boolean;
    /** True when A2UI blocks need input — used for right-rail emphasis only. */
    rightPanelAttention?: boolean;
  };
};

/** Full structured snapshot passed to prompts and tools (JSON-serializable). */
export type WorkspaceAgentSnapshot = {
  authenticated: boolean;
  userId: string | null;
  email: string | null;
  legacyMode: WorkspaceMode | "unauthenticated";
  macroState: WorkspaceMacroState;
  suggestedWorkspaceMode: AgentWorkspaceMode;
  profile: UserProfileRow | null;
  organisation: OrganisationRow | null;
  participations: OrganisationParticipationRow[];
  workspaceCase: WorkspaceOnboardingCaseRow | null;
  activeProgramme: ProgrammeEnrolmentRow | null;
  invoices: InvoiceRow[];
  invoiceSummary: {
    totalCount: number;
    byStatus: Record<string, number>;
    lastUpdated: string | null;
  };
  counterpartyCount: number;
  einvoicingActingRole: "buyer" | "supplier";
};

/** Mutable per-run handle — tools refresh snapshot after writes. */
export type WorkspaceAgentRunContext = {
  snapshot: WorkspaceAgentSnapshot;
  authUserId: string;
  refreshSnapshot: () => Promise<void>;
};
