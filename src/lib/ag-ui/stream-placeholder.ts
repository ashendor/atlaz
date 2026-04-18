/**
 * @deprecated Use `AgentStreamProvider` + `AgentDomainEvent` reducer
 * (`src/lib/ag-ui/types.ts`, `src/components/workspace/agent-stream-provider.tsx`).
 *
 * AG-UI: wire your transport to `dispatch(projectAgUiWireEvent(ev))` or feed
 * the same `TimedAgentEvent[]` pipeline the mock uses.
 */
export type AGUIIntegrationPhase =
  | "idle"
  | "connecting"
  | "streaming"
  | "error";

export interface AGUIStreamAdapterConfig {
  endpoint: string;
}

export function describeAgUiPlaceholder(config: AGUIStreamAdapterConfig): string {
  void config.endpoint;
  return "Use AgentStreamProvider — see lib/ag-ui/ag-ui-bridge.ts for wire mapping.";
}
