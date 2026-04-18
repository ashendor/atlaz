"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, MessageSquare, Sparkles } from "lucide-react";
import type { ConversationMessage } from "@/lib/ag-ui/workspace-types";
import { cn } from "@/lib/utils";

const ease = [0.16, 1, 0.3, 1] as const;

/** Deterministic across Node SSR and browsers (locale/timezone stable). */
function formatMessageTimestamp(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  });
}

const NEAR_BOTTOM_PX = 140;

type MessageBubbleProps = {
  message: ConversationMessage;
  animateEntrance: boolean;
  showStreamCursor: boolean;
};

/** Messenger-style transcript: soft bubbles, no card chrome; assistant reads as editorial rows. */
const MessageBubble = memo(function MessageBubble({
  message: m,
  animateEntrance,
  showStreamCursor,
}: MessageBubbleProps) {
  if (m.role === "system") {
    return (
      <motion.div
        initial={animateEntrance ? { opacity: 0, y: 6 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease }}
        className="flex justify-center px-2"
      >
        <div className="max-w-[min(100%,40rem)] rounded-full border border-border/50 bg-muted/35 px-4 py-2 text-center font-mono text-[11px] leading-snug text-muted-foreground shadow-sm backdrop-blur-sm">
          <span className="mr-2 inline-flex items-center align-middle">
            <Activity className="inline h-3 w-3 opacity-70" aria-hidden />
          </span>
          {m.content}
        </div>
      </motion.div>
    );
  }

  if (m.role === "user") {
    return (
      <motion.div
        initial={animateEntrance ? { opacity: 0, y: 8, scale: 0.99 } : false}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.34, ease }}
        className="flex justify-end pl-8 md:pl-16"
      >
        <div className="max-w-[min(100%,28rem)] space-y-1">
          <div className="flex justify-end pr-1">
            <time
              dateTime={m.createdAt}
              className="text-[10px] tabular-nums text-muted-foreground/80"
              suppressHydrationWarning
            >
              {formatMessageTimestamp(m.createdAt)}
            </time>
          </div>
          <div
            className={cn(
              "rounded-2xl rounded-tr-md px-4 py-3 shadow-sm backdrop-blur-md",
              "bg-primary/[0.11] text-foreground",
              "ring-1 ring-primary/[0.12]",
            )}
          >
            <p className="type-chat whitespace-pre-wrap text-[15px] leading-relaxed">
              {m.content}
            </p>
          </div>
        </div>
      </motion.div>
    );
  }

  /* assistant */
  return (
    <motion.div
      initial={animateEntrance ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, ease }}
      className="flex gap-3 pr-2 md:gap-3.5"
    >
      <div
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/[0.1] ring-1 ring-primary/15 md:h-9 md:w-9"
        aria-hidden
      >
        <Sparkles className="h-4 w-4 text-primary md:h-[17px] md:w-[17px]" />
      </div>
      <div className="min-w-0 flex-1 space-y-1.5 pb-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0 text-[11px] text-muted-foreground">
          <span className="font-medium text-foreground/88">Guide</span>
          <span className="text-muted-foreground/45">·</span>
          <time
            dateTime={m.createdAt}
            className="tabular-nums opacity-90"
            suppressHydrationWarning
          >
            {formatMessageTimestamp(m.createdAt)}
          </time>
        </div>
        <div className="max-w-[min(100%,36rem)] border-l-2 border-primary/[0.18] pl-4">
          <p className="type-chat whitespace-pre-wrap text-[15px] leading-[1.65] text-foreground/92">
            {m.content}
            {showStreamCursor ? (
              <span className="ml-0.5 inline-block h-[1.05em] w-px animate-pulse bg-primary align-middle opacity-90" />
            ) : null}
          </p>
        </div>
      </div>
    </motion.div>
  );
});

export function AgentConversationPanel({
  messages,
  isStreaming,
  emptyHint,
  className,
  hideSystemMessages,
  resetKey,
}: {
  messages: ConversationMessage[];
  isStreaming?: boolean;
  emptyHint?: string;
  className?: string;
  hideSystemMessages?: boolean;
  resetKey?: string;
}) {
  const list = hideSystemMessages
    ? messages.filter((m) => m.role !== "system")
    : messages;

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const prevListLenRef = useRef(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const fn = () => setReduceMotion(mq.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);

  const listGrew = list.length > prevListLenRef.current;

  useLayoutEffect(() => {
    prevListLenRef.current = list.length;
  });

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    stickToBottomRef.current =
      scrollHeight - scrollTop - clientHeight < NEAR_BOTTOM_PX;
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !stickToBottomRef.current) return;
    const behavior: ScrollBehavior =
      reduceMotion || !listGrew ? "auto" : "smooth";
    requestAnimationFrame(() => {
      scrollToBottom(behavior);
    });
  }, [list.length, listGrew, reduceMotion, scrollToBottom]);

  useLayoutEffect(() => {
    if (!isStreaming || !stickToBottomRef.current) return;
    scrollToBottom("auto");
  }, [isStreaming, messages, scrollToBottom]);

  useEffect(() => {
    const scrollEl = scrollRef.current;
    const inner = contentRef.current;
    if (!scrollEl || !inner) return;
    const ro = new ResizeObserver(() => {
      if (!stickToBottomRef.current) return;
      scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: "auto" });
    });
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  const lastAssistantId =
    [...list].reverse().find((m) => m.role === "assistant")?.id ?? null;

  const lastIndex = list.length - 1;

  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      className={cn(
        "relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain",
        className,
      )}
    >
      <div
        ref={contentRef}
        className="relative mx-auto flex max-w-3xl flex-col gap-7 px-4 py-8 md:gap-8 md:px-8 md:py-10"
      >
        {list.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
            className="empty-state-ambient group/empty px-8 py-14 text-center"
          >
            <div className="pointer-events-none absolute -top-px left-1/2 h-24 w-[min(100%,320px)] -translate-x-1/2 rounded-full bg-primary/[0.06] opacity-90 transition-opacity duration-500 group-hover/empty:opacity-100" />
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.08, duration: 0.45, ease }}
              className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border/60 bg-muted/40 shadow-sm"
            >
              <MessageSquare className="h-[22px] w-[22px] text-primary/90" />
            </motion.div>
            <p className="relative mx-auto mt-5 max-w-md type-secondary">
              {emptyHint ??
                "Your conversation will appear here. We’ll guide you one step at a time."}
            </p>
            <div className="relative mt-8 flex justify-center gap-2">
              <div
                className="h-1.5 w-28 animate-pulse rounded-full bg-muted-foreground/20 opacity-90"
                aria-hidden
              />
              <div
                className="h-1.5 w-16 animate-pulse rounded-full bg-muted-foreground/18 opacity-80 [animation-delay:220ms]"
                aria-hidden
              />
            </div>
          </motion.div>
        ) : null}

        {list.map((m, i) => {
          const isLastAssistant =
            m.role === "assistant" && m.id === lastAssistantId;
          const showStreamCursor = Boolean(
            isLastAssistant && (isStreaming || m.isStreaming),
          );
          const animateEntrance =
            Boolean(listGrew && i === lastIndex && list.length > 0) &&
            !reduceMotion;
          return (
            <MessageBubble
              key={m.id}
              message={m}
              animateEntrance={animateEntrance}
              showStreamCursor={showStreamCursor}
            />
          );
        })}

        <AnimatePresence initial={false}>
          {isStreaming ? (
            <motion.div
              key="typing"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.3, ease }}
              className="flex items-center gap-2 pl-11 text-xs font-medium text-muted-foreground md:pl-12"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/35 opacity-40" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary/80" />
              </span>
              <span className="tracking-wide">Writing…</span>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="h-px w-full shrink-0" aria-hidden />
      </div>
    </div>
  );
}
