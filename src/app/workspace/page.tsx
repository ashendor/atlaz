import { UnifiedWorkspaceApp } from "@/components/workspace/unified-workspace-app";

/**
 * Single product surface: all auth, onboarding choice, and program work stays here.
 * Mode comes from Supabase + `workspace_onboarding_cases` — see `WorkspaceControllerProvider`.
 */
export default function WorkspacePage() {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <UnifiedWorkspaceApp />
    </div>
  );
}
