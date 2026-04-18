/**
 * Structured final output for all three agents — enforced by the OpenAI Agents SDK output schema.
 * The runner merges safe metadata (e.g. which specialist ran) after validation.
 */

import { z } from "zod";

export const commentaryLineSchema = z.object({
  type: z.enum([
    "thinking",
    "system",
    "guidance",
    "action_prompt",
    "success",
    "error",
  ]),
  content: z.string().min(1),
  /** Which agent is speaking — required for UI identity */
  agent: z.enum(["workspace", "onboarding", "programme"]),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const agentTurnOutputSchema = z.object({
  workspaceMode: z.enum([
    "access",
    "onboarding",
    "activation",
    "programme_launcher",
    "einvoicing",
  ]),
  /**
   * Center commentary stream — at least one entry; prefer guidance or action_prompt first for the headline.
   */
  commentary: z.array(commentaryLineSchema).min(1),
  /** Optional short headline; if omitted, the client uses the first guidance / action_prompt line. */
  centerMessage: z.string().optional(),
  centerContextSummary: z.string().optional(),
  /** Raw A2UI blocks — parsed through `parseA2UIPayload` before rendering. */
  a2ui: z.array(z.any()).optional(),
  topBar: z
    .object({
      entityName: z.string().optional(),
      programType: z.string().optional(),
      onboardingStage: z.string().optional(),
      progressPercent: z.number().optional(),
    })
    .optional(),
  roleContextHint: z.string().optional(),
  nextAction: z
    .object({
      label: z.string(),
      kind: z.string(),
    })
    .optional(),
});

export type AgentTurnOutputParsed = z.infer<typeof agentTurnOutputSchema>;
