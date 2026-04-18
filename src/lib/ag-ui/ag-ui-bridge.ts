/**
 * Bridge between wire-format `@ag-ui/core` events and our `AgentDomainEvent`
 * reducer input. Import lazily from UI code to avoid pulling the full AG-UI
 * client into SSR-critical paths until you connect a real stream.
 *
 * Example (pseudo):
 *
 *   import type { AGUIEvent } from "@ag-ui/core";
 *   export function projectAgUiWireEvent(ev: AGUIEvent): AgentDomainEvent | null {
 *     switch (ev.type) {
 *       case EventType.TEXT_MESSAGE_CONTENT:
 *         return { kind: "text_message_content", messageId: ev.messageId, delta: ev.delta };
 *       ...
 *     }
 *   }
 *
 * Then: `eventSource.onmessage = (raw) => dispatch(projectAgUiWireEvent(parse(raw)))`.
 *
 * Onboarding lifecycle: wire `OnboardingLifecycleEvent` (see
 * `src/lib/onboarding/ag-ui/lifecycle-events.ts`) through
 * `expandOnboardingLifecycleEvent` → `AgentDomainEvent`, or merge server events
 * into the same reducer once AG-UI exposes CUSTOM channel types.
 */
import type { AgentDomainEvent } from "@/lib/ag-ui/types";

/** Placeholder — returns null until you connect a real parser. */
export function tryProjectWireEvent(raw: unknown): AgentDomainEvent | null {
  void raw;
  return null;
}

/** Serialize domain events for the inspector / replay log (debug). */
export function formatDomainEventForLog(event: AgentDomainEvent): string {
  return JSON.stringify(event);
}
