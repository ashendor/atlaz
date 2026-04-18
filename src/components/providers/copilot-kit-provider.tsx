"use client";

import { CopilotKit } from "@copilotkit/react-core";

/**
 * Workspace-only CopilotKit shell.
 * AG-UI events flow between this provider and `/api/copilotkit` over the
 * CopilotKit transport. Enable `debug` during integration to trace chunks.
 */
export function CopilotKitProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CopilotKit
      runtimeUrl="/api/copilotkit"
      agent="default"
      /**
       * Dev inspector can render CopilotKit chat views that assume every
       * `message.content[]` part is defined; sparse arrays throw
       * `Cannot read properties of undefined (reading 'type')`. We use a custom
       * workspace composer, not CopilotChat — keep inspector off until wired.
       */
      enableInspector={false}
      showDevConsole={false}
    >
      {children}
    </CopilotKit>
  );
}
