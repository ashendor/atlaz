import { CopilotKitProvider } from "@/components/providers/copilot-kit-provider";
import { WorkspaceControllerProvider } from "@/components/workspace/workspace-controller";
import { WorkspaceViewportShell } from "@/components/workspace/workspace-viewport-shell";

/**
 * `/workspace` route:
 * - **Viewport shell** — `WorkspaceViewportShell` (client): `100dvh` clip + `html`/`body`
 *   overflow lock so the document never scrolls.
 * - **WorkspaceControllerProvider** — Supabase session + DB-backed mode (`lib/db/workspace.ts`).
 *   A2UI right rail + AG-UI events update the same shell without route changes.
 */
export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CopilotKitProvider>
      <WorkspaceControllerProvider>
        <WorkspaceViewportShell>{children}</WorkspaceViewportShell>
      </WorkspaceControllerProvider>
    </CopilotKitProvider>
  );
}
