"use client";

import { memo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/**
 * Composer sends user text into the conversation. Wire `onSend` to
 * `useCopilotChatHeadless_c().sendMessage` when you want live AG-UI streaming,
 * or bridge to your own transport.
 */
export const WorkspaceComposer = memo(function WorkspaceComposer({
  onSend,
  disabled,
  placeholder = "Program desk — eligibility, KYC package, facility terms, approval packet…",
}: {
  onSend: (text: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);

  function submit() {
    const t = value.trim();
    if (!t) return;
    onSend(t);
    setValue("");
  }

  // Non-scrolling composer chrome; sits under the scrollable conversation column.
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 shrink-0 border-t border-border/75 bg-card/80 px-3 py-4 shadow-[0_-28px_64px_-32px_var(--ds-shadow)] backdrop-blur-2xl md:px-6"
    >
      <div className="hairline-top absolute top-0 right-6 left-6 opacity-55" />
      <div className="pointer-events-none absolute top-0 right-8 left-8 h-px bg-border/45" />
      <div className="relative mx-auto flex max-w-3xl flex-col gap-3">
        <div
          className={cn(
            "glass-panel flex items-end gap-2 rounded-2xl p-2 pl-3 transition-[box-shadow,border-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            focused || value.length > 0
              ? "glow-ring-soft border-primary/25"
              : "border-border/80",
          )}
        >
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="focus-ring-premium mb-0.5 h-10 w-10 shrink-0 rounded-xl text-muted-foreground transition-[color,background-color,box-shadow] duration-200 hover:bg-muted/65 hover:text-foreground"
            aria-label="Attach context"
          >
            <Paperclip className="h-[18px] w-[18px]" />
          </Button>
          <Textarea
            value={value}
            disabled={disabled}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={placeholder}
            className="min-h-[48px] max-h-40 resize-none border-0 bg-transparent py-3 text-base leading-relaxed tracking-tight placeholder:text-muted-foreground/55 focus-visible:ring-0 focus-visible:outline-none"
          />
          <motion.div whileTap={{ scale: 0.96 }} className="mb-0.5 shrink-0">
            <Button
              type="button"
              size="icon"
              disabled={disabled || !value.trim()}
              onClick={submit}
              className="focus-ring-premium btn-gradient-primary h-11 w-11 rounded-xl transition-[filter,transform,opacity] duration-200 active:scale-[0.98] disabled:opacity-40"
              aria-label="Send message"
            >
              <ArrowUp className="h-[18px] w-[18px]" />
            </Button>
          </motion.div>
        </div>
        <p className="type-secondary px-1">
          Program desk runtime — configure{" "}
          <code className="rounded-md border border-border/75 bg-muted/50 px-1.5 py-0.5 font-mono text-xs text-foreground/85">
            OPENAI_BASE_URL
          </code>
          ,{" "}
          <code className="rounded-md border border-border/75 bg-muted/50 px-1.5 py-0.5 font-mono text-xs text-foreground/85">
            OPENAI_API_KEY
          </code>
          ,{" "}
          <code className="rounded-md border border-border/75 bg-muted/50 px-1.5 py-0.5 font-mono text-xs text-foreground/85">
            OPENAI_MODEL
          </code>{" "}
          for live completions (defaults: local Ollama).
        </p>
      </div>
    </motion.div>
  );
});

WorkspaceComposer.displayName = "WorkspaceComposer";
