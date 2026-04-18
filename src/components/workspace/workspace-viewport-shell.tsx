"use client";

import { useEffect, type ReactNode } from "react";

/**
 * Workspace route viewport shell — architecture:
 *
 * - **Viewport shell** (`h-dvh`, `overflow-hidden`): one screen tall; no growth past the
 *   dynamic viewport. `overscroll-none` reduces scroll chaining to the document on trackpads.
 * - **Document scroll lock** (effect): while `/workspace` is mounted, `html`/`body` overflow
 *   is hidden so stray portals or margin collapse cannot create body scroll. Restored on leave.
 *
 * Children should implement the inner grid: fixed chrome (header, rails, pipeline strips,
 * composer) vs a single vertically scrollable region (`min-h-0` + `ScrollArea` / `overflow-y-auto`
 * only on the message stream).
 */
export function WorkspaceViewportShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
    };
  }, []);

  return (
    <div className="flex h-dvh max-h-dvh min-h-0 w-full flex-col overflow-hidden overscroll-none bg-transparent">
      {children}
    </div>
  );
}
