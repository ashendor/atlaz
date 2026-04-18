/**
 * Legacy placeholder — the real workspace runtime lives in `src/lib/agents/`
 * (`workspace-agent`, `onboarding-agent`, `programme-agent`, `runner.ts`, POST `/api/agent/run`).
 * CopilotKit may later bridge to the same agents via `AbstractAgent` if needed.
 */
export type AgentBlueprint = {
  name: string;
  description: string;
};

export const primaryAgentBlueprint: AgentBlueprint = {
  name: "workspace-orchestrator",
  description: "See lib/agents/workspace-agent.ts — Workspace → Onboarding / Programme handoffs.",
};

export type AgentsSdkStub = {
  conductor: unknown | null;
};

export const agentsSdkStub: AgentsSdkStub = {
  conductor: null,
};
