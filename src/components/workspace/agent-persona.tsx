"use client";

/**
 * Generic agent identity for the workspace commentary layer — no journey-specific copy.
 * Icons and accents distinguish Workspace / Onboarding / Programme at a glance.
 */

import type { LucideIcon } from "lucide-react";
import {
  Bolt,
  ListTodo,
  Orbit,
} from "lucide-react";
import { AGENT_DISPLAY } from "@/lib/agents/agent-display";
import type { AgentId } from "@/lib/agents/types";
import { cn } from "@/lib/utils";

export type AgentPersona = {
  displayName: string;
  roleLabel: string;
  Icon: LucideIcon;
  accentRing: string;
  accentBg: string;
  accentText: string;
};

export const AGENT_PERSONA: Record<AgentId, AgentPersona> = {
  workspace: {
    ...AGENT_DISPLAY.workspace,
    Icon: Orbit,
    accentRing: "ring-blue-500/25",
    accentBg: "bg-blue-500/[0.07]",
    accentText: "text-blue-600 dark:text-blue-400",
  },
  onboarding: {
    ...AGENT_DISPLAY.onboarding,
    Icon: ListTodo,
    accentRing: "ring-teal-500/30",
    accentBg: "bg-teal-500/[0.08]",
    accentText: "text-teal-700 dark:text-teal-400",
  },
  programme: {
    ...AGENT_DISPLAY.programme,
    Icon: Bolt,
    accentRing: "ring-violet-500/30",
    accentBg: "bg-violet-500/[0.08]",
    accentText: "text-violet-700 dark:text-violet-400",
  },
};

export function getAgentPersona(agent: AgentId): AgentPersona {
  return AGENT_PERSONA[agent] ?? AGENT_PERSONA.workspace;
}

export function AgentAvatar({
  agent,
  className,
  typing,
}: {
  agent: AgentId;
  className?: string;
  /** Pulsing ring while the agent is thinking */
  typing?: boolean;
}) {
  const p = getAgentPersona(agent);
  const Icon = p.Icon;
  return (
    <div
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-2xl border border-border/40 bg-background/60 shadow-sm backdrop-blur-sm",
        p.accentBg,
        p.accentRing,
        typing && "animate-pulse ring-2",
        className,
      )}
      aria-hidden
    >
      <Icon className={cn("size-4", p.accentText)} strokeWidth={1.75} />
    </div>
  );
}

export function AgentHeader({
  agent,
  className,
}: {
  agent: AgentId;
  className?: string;
}) {
  const p = getAgentPersona(agent);
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5", className)}>
      <span className="text-[0.7rem] font-semibold tracking-tight text-muted-foreground">
        {p.displayName}
      </span>
      <span className="text-[0.65rem] text-muted-foreground/75">{p.roleLabel}</span>
    </div>
  );
}
