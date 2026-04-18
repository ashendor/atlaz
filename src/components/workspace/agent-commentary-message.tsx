"use client";

/**
 * Renders one structured agent commentary line — driven only by AgentCommentaryMessage (no mock copy).
 */

import { motion } from "framer-motion";
import type { AgentCommentaryMessage, AgentId } from "@/lib/agents/types";
import { cn } from "@/lib/utils";
import { AgentAvatar, AgentHeader, getAgentPersona } from "@/components/workspace/agent-persona";

const ease = [0.16, 1, 0.3, 1] as const;

function cardClass(type: AgentCommentaryMessage["type"], delivery: AgentCommentaryMessage["delivery"]) {
  if (delivery === "fallback") {
    return "border-amber-500/35 bg-amber-500/[0.07]";
  }
  switch (type) {
    case "thinking":
      return "border-border/35 bg-muted/25";
    case "system":
      return "border-transparent bg-transparent";
    case "guidance":
      return "border-border/40 bg-muted/30";
    case "action_prompt":
      return "border-primary/35 bg-primary/[0.06] shadow-[0_0_32px_-16px_color-mix(in_oklab,var(--primary)_22%,transparent)]";
    case "success":
      return "border-emerald-500/25 bg-emerald-500/[0.08]";
    case "error":
      return "border-destructive/30 bg-destructive/[0.08]";
    default:
      return "border-border/40 bg-muted/25";
  }
}

function textClass(type: AgentCommentaryMessage["type"], delivery: AgentCommentaryMessage["delivery"]) {
  if (delivery === "fallback") return "text-sm leading-relaxed text-foreground";
  switch (type) {
    case "thinking":
      return "text-sm leading-relaxed text-muted-foreground";
    case "system":
      return "text-xs leading-relaxed text-muted-foreground";
    case "guidance":
      return "text-[0.9375rem] leading-relaxed text-foreground";
    case "action_prompt":
      return "text-[0.9375rem] font-medium leading-relaxed text-foreground";
    case "success":
      return "text-sm leading-relaxed text-foreground";
    case "error":
      return "text-sm leading-relaxed text-destructive";
    default:
      return "text-sm text-foreground";
  }
}

function ThinkingLine({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex gap-1" aria-hidden>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-1 rounded-full bg-muted-foreground/50"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{
              duration: 1.15,
              repeat: Infinity,
              delay: i * 0.16,
              ease: "easeInOut",
            }}
          />
        ))}
      </span>
      <span className="text-sm text-muted-foreground">{text}</span>
    </div>
  );
}

export function AgentCommentaryMessageRow({
  message: m,
  index,
  showDebug,
}: {
  message: AgentCommentaryMessage;
  index: number;
  showDebug: boolean;
}) {
  const persona = getAgentPersona(m.agent);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease, delay: Math.min(index * 0.045, 0.35) }}
      className="flex gap-3"
    >
      <AgentAvatar agent={m.agent} typing={m.type === "thinking"} />
      <div
        className={cn(
          "min-w-0 max-w-[min(100%,32rem)] rounded-2xl border px-4 py-3.5 shadow-sm backdrop-blur-[2px]",
          cardClass(m.type, m.delivery),
          m.type === "system" && m.delivery === "agent" && "px-0 py-1",
        )}
      >
        {m.type !== "system" || m.delivery === "fallback" ? (
          <div className="mb-2 flex items-start gap-2">
            <AgentHeader agent={m.agent} />
          </div>
        ) : (
          <p className="mb-1 text-[0.7rem] font-semibold text-muted-foreground">
            {persona.displayName}
          </p>
        )}

        {m.type === "thinking" ? (
          <ThinkingLine text={m.content} />
        ) : (
          <p className={cn(textClass(m.type, m.delivery))}>{m.content}</p>
        )}

        {showDebug ? (
          <p className="mt-2 font-mono text-[0.65rem] text-muted-foreground/60">
            {m.timestamp}
            {m.metadata && Object.keys(m.metadata).length > 0
              ? ` · ${JSON.stringify(m.metadata)}`
              : ""}
          </p>
        ) : null}
      </div>
    </motion.div>
  );
}

export function AgentTypingRow({ agent }: { agent: AgentId }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-3"
      aria-live="polite"
      aria-busy
    >
      <AgentAvatar agent={agent} typing />
      <div
        className={cn(
          "flex min-h-[3.25rem] min-w-0 max-w-[min(100%,28rem)] flex-1 items-center rounded-2xl border border-dashed border-border/50 bg-muted/20 px-4 py-3",
          getAgentPersona(agent).accentBg,
        )}
      >
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="size-1.5 rounded-full bg-muted-foreground/55"
              animate={{ opacity: [0.35, 1, 0.35] }}
              transition={{
                duration: 1.1,
                repeat: Infinity,
                delay: i * 0.18,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
        <span className="sr-only">Agent is responding</span>
      </div>
    </motion.div>
  );
}
