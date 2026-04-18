"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Building2, Factory, Landmark, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** Slightly compact canvas — Supplier nudged up, Funder nudged left for clearer alignment. */
const VBW = 640;
const VBH = 565;
const cx = 320;
const cy = 278;

const buyer = { x: 44, y: 118 };
/** Supplier sits left of center — icon + label align to the left side of the diagram. */
const supplier = { x: 248, y: 436 };
const funder = { x: 556, y: 118 };

/**
 * Label anchor along each hub→entity spoke (t=0 hub, t=1 entity).
 * Buyer: higher t — pill sits closer to Buyer, clear of the AI disc.
 * Funder: lower t — closer to hub, clear of the Funder tile.
 * Supplier: mid-to-lower spoke so “Risk checked” sits between hub and Supplier; optional % nudge.
 */
const LABEL_T_BUYER = 0.76;
const LABEL_T_FUNDER = 0.33;
/** Along hub→supplier spoke: below prior position, still above Supplier node. */
const LABEL_T_SUPPLIER = 0.56;

function spokePoint(
  ex: number,
  ey: number,
  t: number,
): { left: number; top: number } {
  const x = cx + (ex - cx) * t;
  const y = cy + (ey - cy) * t;
  return { left: (x / VBW) * 100, top: (y / VBH) * 100 };
}

const paths = [
  {
    id: "p-buyer",
    d: `M ${cx} ${cy} L ${buyer.x} ${buyer.y}`,
    labelPct: spokePoint(buyer.x, buyer.y, LABEL_T_BUYER),
    caption: "Invoice captured",
    delay: 0,
    flowDelay: "0s",
  },
  {
    id: "p-supplier",
    d: `M ${cx} ${cy} L ${supplier.x} ${supplier.y}`,
    labelPct: spokePoint(supplier.x, supplier.y, LABEL_T_SUPPLIER),
    /** Nudge left + slightly down so the pill clears the spoke and reads “below” the hub band. */
    labelNudgePct: { left: -3.4, top: 1.2 } as const,
    caption: "Risk checked",
    delay: 0.08,
    flowDelay: "-0.75s",
  },
  {
    id: "p-funder",
    d: `M ${cx} ${cy} L ${funder.x} ${funder.y}`,
    labelPct: spokePoint(funder.x, funder.y, LABEL_T_FUNDER),
    caption: "Funding triggered",
    delay: 0.16,
    flowDelay: "-1.35s",
  },
] as const;

/** Stat chips — top corners; center stays clear for the diagram. */
const statCards = [
  {
    text: "AED 120K financed",
    delay: 0.35,
    className: "left-4 top-[11%] z-[6] md:left-5 md:top-[12%]",
  },
  {
    text: "KYC verified",
    delay: 0.5,
    className: "right-4 top-[11%] z-[6] md:right-5 md:top-[12%]",
  },
] as const;

const CHAT_LINES = [
  "Invoice captured — linking Buyer and Supplier.",
  "Risk checked. KYC verified.",
  "Approved instantly. Notifying Funder…",
] as const;

function HeroOrchestrationChatBar({ reduce }: { reduce: boolean }) {
  const [lineIndex, setLineIndex] = useState(0);
  const [visible, setVisible] = useState("");
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (reduce) {
      setVisible(CHAT_LINES[0]);
      return;
    }

    const full = CHAT_LINES[lineIndex % CHAT_LINES.length];
    let pos = 0;
    setVisible("");

    const clearTimers = () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };

    const typeStep = () => {
      pos += 1;
      setVisible(full.slice(0, pos));
      if (pos < full.length) {
        timeoutRef.current = setTimeout(typeStep, 28);
      } else {
        timeoutRef.current = setTimeout(() => {
          setLineIndex((i) => i + 1);
        }, 2800);
      }
    };

    timeoutRef.current = setTimeout(typeStep, 420);
    return () => clearTimers();
  }, [lineIndex, reduce]);

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.42, duration: 0.55, ease }}
      className="relative mt-4 w-full sm:mt-5"
    >
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border border-white/50",
          "bg-gradient-to-b from-white/60 via-card/45 to-card/25",
          "shadow-[var(--ds-shadow-float),0_0_60px_-28px_color-mix(in_oklab,var(--primary)_18%,transparent)]",
          "backdrop-blur-2xl backdrop-saturate-150",
          "dark:border-white/12 dark:from-white/[0.09] dark:via-white/[0.05] dark:to-transparent",
          "ring-1 ring-inset ring-white/55 dark:ring-white/10",
        )}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.55]"
          style={{
            background:
              "linear-gradient(105deg, color-mix(in oklab, var(--primary) 8%, transparent) 0%, transparent 42%, color-mix(in oklab, var(--ds-accent-secondary) 6%, transparent) 100%)",
          }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent sm:inset-x-6"
          aria-hidden
        />
        <div className="relative flex items-center gap-2.5 px-3.5 py-2 sm:gap-3 sm:px-5 sm:py-2.5">
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-8 sm:w-8",
              "border border-primary/30 bg-primary/[0.11]",
              "shadow-[0_0_18px_-8px_color-mix(in_oklab,var(--primary)_50%,transparent)]",
              "dark:border-primary/25 dark:bg-primary/15",
            )}
            aria-hidden
          >
            <Sparkles className="h-3.5 w-3.5 text-primary sm:h-4 sm:w-4" />
          </span>
          <p
            className="min-h-0 min-w-0 flex-1 text-left text-[11px] font-medium leading-snug tracking-tight text-foreground/92 sm:text-[12px]"
            aria-live="polite"
          >
            {visible}
            {!reduce && (
              <span
                className="ml-0.5 inline-block h-[0.95em] w-px translate-y-px bg-primary align-middle animate-pulse"
                aria-hidden
              />
            )}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function FlowEdge({
  d,
  reduce,
  flowDelay,
}: {
  d: string;
  reduce: boolean;
  flowDelay: string;
}) {
  return (
    <>
      <path
        d={d}
        stroke="currentColor"
        strokeWidth={1.2}
        strokeLinecap="round"
        className="text-primary/[0.14]"
        fill="none"
      />
      <path
        d={d}
        stroke="url(#hero-flow-grad)"
        strokeWidth={1.35}
        strokeLinecap="round"
        strokeDasharray="10 14"
        fill="none"
        className={cn("text-primary/55", !reduce && "animate-hero-orchestration-flow")}
        style={reduce ? undefined : { animationDelay: flowDelay }}
      />
      <path
        d={d}
        stroke="url(#hero-flow-soft)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray="5 22"
        fill="none"
        opacity={0.32}
        className={cn(!reduce && "animate-hero-orchestration-flow-soft")}
        style={reduce ? undefined : { animationDelay: flowDelay }}
      />
    </>
  );
}

export function LandingHeroVisual() {
  const reduce = useReducedMotion();

  return (
    <div className="relative mx-auto w-full max-w-[min(100%,860px)] lg:mx-0 lg:max-w-none">
      {/* Illustration + chat share this width so the bar matches the image card. */}
      <div
        className={cn(
          "relative overflow-hidden rounded-[1.75rem]",
          "border border-white/35 shadow-[var(--ds-shadow-float),0_0_100px_-48px_color-mix(in_oklab,var(--primary)_22%,transparent)]",
          "bg-gradient-to-br from-white/55 via-card/35 to-card/[0.18]",
          "backdrop-blur-2xl backdrop-saturate-150",
          "dark:border-white/12 dark:from-white/[0.09] dark:via-white/[0.04] dark:to-transparent",
        )}
      >
        <div
          className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/45 to-transparent opacity-70 dark:from-white/[0.12] dark:opacity-100"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-px rounded-[calc(1.75rem-1px)] ring-1 ring-inset ring-white/55 dark:ring-white/10"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.5]"
          style={{
            background:
              "radial-gradient(ellipse 72% 58% at 50% 44%, color-mix(in oklab, var(--primary) 14%, transparent) 0%, transparent 68%)",
          }}
        />

        <div
          className="relative aspect-[640/565] w-full min-h-[360px] pb-3 sm:min-h-[420px] md:min-h-[480px] lg:min-h-[520px]"
          role="img"
          aria-label="AtlaZ AI orchestrates Buyer, Supplier, and Funder with animated data flows between them."
        >
          <svg
            viewBox={`0 0 ${VBW} ${VBH}`}
            className="absolute inset-0 h-full w-full"
            fill="none"
            aria-hidden
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient
                id="hero-flow-grad"
                gradientUnits="userSpaceOnUse"
                x1={cx}
                y1={cy}
                x2={supplier.x}
                y2={supplier.y}
              >
                <stop
                  offset="0%"
                  stopColor="var(--primary)"
                  stopOpacity={0.2}
                />
                <stop
                  offset="50%"
                  stopColor="var(--primary)"
                  stopOpacity={0.9}
                />
                <stop
                  offset="100%"
                  stopColor="var(--ds-accent-secondary)"
                  stopOpacity={0.5}
                />
              </linearGradient>
              <linearGradient
                id="hero-flow-soft"
                gradientUnits="userSpaceOnUse"
                x1={buyer.x}
                y1={buyer.y}
                x2={funder.x}
                y2={funder.y}
              >
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0} />
                <stop offset="50%" stopColor="var(--primary)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="var(--ds-accent-secondary)" stopOpacity={0} />
              </linearGradient>
            </defs>

            {paths.map((p) => (
              <FlowEdge
                key={p.id}
                d={p.d}
                reduce={!!reduce}
                flowDelay={p.flowDelay}
              />
            ))}
          </svg>

          {paths.map((p) => (
            <motion.div
              key={`cap-${p.id}`}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 + p.delay, duration: 0.5, ease }}
              className="pointer-events-none absolute z-[5]"
              style={{
                left: `${p.labelPct.left + ("labelNudgePct" in p ? p.labelNudgePct.left : 0)}%`,
                top: `${p.labelPct.top + ("labelNudgePct" in p ? p.labelNudgePct.top : 0)}%`,
                transform: "translate(-50%, -50%)",
              }}
            >
              <span
                className={cn(
                  "whitespace-nowrap rounded-full border border-white/45 shadow-sm",
                  "bg-background/45 px-2.5 py-1.5 text-[10px] font-medium leading-normal tracking-wide",
                  "text-foreground/85 backdrop-blur-xl backdrop-saturate-150 sm:text-[11px]",
                  "dark:border-white/12 dark:bg-white/[0.06]",
                )}
              >
                {p.caption}
              </span>
            </motion.div>
          ))}

          {statCards.map((card, i) => (
            <motion.div
              key={card.text}
              initial={reduce ? false : { opacity: 0, y: 10, filter: "blur(6px)" }}
              animate={
                reduce
                  ? { opacity: 1, y: 0, filter: "blur(0px)" }
                  : {
                      opacity: 1,
                      y: [0, -3, 0],
                      filter: "blur(0px)",
                    }
              }
              transition={
                reduce
                  ? { delay: card.delay, duration: 0.55, ease }
                  : {
                      opacity: { delay: card.delay, duration: 0.55, ease },
                      filter: { delay: card.delay, duration: 0.55, ease },
                      y: {
                        delay: card.delay + 0.5,
                        duration: 4 + i * 0.4,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                    }
              }
              className={cn(
                "pointer-events-none absolute max-w-[13rem] md:max-w-[14rem]",
                card.className,
              )}
            >
              <div
                className={cn(
                  "rounded-xl border border-white/40 bg-card/40 px-3 py-2 md:px-3.5 md:py-2.5",
                  "text-[11px] font-medium leading-snug text-foreground/90 md:text-xs",
                  "shadow-[0_12px_40px_-24px_var(--ds-shadow),inset_0_1px_0_0_rgba(255,255,255,0.55)]",
                  "backdrop-blur-xl backdrop-saturate-150 dark:border-white/12 dark:bg-white/[0.06] dark:shadow-[0_12px_40px_-24px_rgba(0,0,0,0.45),inset_0_1px_0_0_rgba(255,255,255,0.06)]",
                )}
              >
                {card.text}
              </div>
            </motion.div>
          ))}

          <EntityNode
            x={buyer.x}
            y={buyer.y}
            icon={Building2}
            label="Buyer"
            delay={0.1}
            reduce={!!reduce}
          />
          <EntityNode
            x={supplier.x}
            y={supplier.y}
            icon={Factory}
            label="Supplier"
            delay={0.14}
            reduce={!!reduce}
            align="start"
          />
          <EntityNode
            x={funder.x}
            y={funder.y}
            icon={Landmark}
            label="Funder"
            delay={0.18}
            reduce={!!reduce}
          />

          <div
            className="pointer-events-none absolute left-1/2 top-1/2 z-[4] -translate-x-1/2 -translate-y-1/2"
            style={{ width: 140, height: 140 }}
          >
            {!reduce && (
              <>
                <motion.div
                  className="absolute inset-0 rounded-full bg-primary/20 blur-2xl"
                  animate={{ opacity: [0.35, 0.55, 0.35], scale: [1, 1.08, 1] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.div
                  className="absolute inset-2 rounded-full bg-primary/12 blur-xl"
                  animate={{ opacity: [0.25, 0.45, 0.25] }}
                  transition={{
                    duration: 2.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.3,
                  }}
                />
              </>
            )}
            <motion.div
              initial={reduce ? false : { scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.08, duration: 0.55, ease }}
              className={cn(
                "relative flex h-full w-full flex-col items-center justify-center overflow-visible rounded-full pb-1",
                "border border-primary/30 bg-gradient-to-b from-white/75 via-card/50 to-card/35",
                "shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_22%,transparent),0_24px_56px_-30px_color-mix(in_oklab,var(--primary)_48%,transparent),inset_0_1px_0_0_rgba(255,255,255,0.65)]",
                "backdrop-blur-xl backdrop-saturate-150 dark:from-white/[0.12] dark:via-white/[0.06] dark:to-transparent dark:shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_28%,transparent),0_24px_56px_-30px_color-mix(in_oklab,var(--primary)_40%,transparent),inset_0_1px_0_0_rgba(255,255,255,0.08)]",
              )}
            >
              {!reduce && (
                <motion.div
                  className="absolute inset-0 rounded-full border border-primary/20"
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                />
              )}
              <Sparkles className="relative z-[1] h-8 w-8 text-primary sm:h-9 sm:w-9" aria-hidden />
              <span className="relative z-[1] mt-2 max-w-[7rem] text-center text-[11px] font-semibold leading-snug tracking-tight text-foreground/95 sm:text-xs">
                AtlaZ AI
              </span>
            </motion.div>
          </div>
        </div>
      </div>

      <HeroOrchestrationChatBar reduce={!!reduce} />
    </div>
  );
}

function EntityNode({
  x,
  y,
  icon: Icon,
  label,
  delay,
  reduce,
  align = "center",
}: {
  x: number;
  y: number;
  icon: LucideIcon;
  label: string;
  delay: number;
  reduce: boolean;
  align?: "center" | "start";
}) {
  const isStart = align === "start";
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.15 + delay, duration: 0.45, ease }}
      className={cn(
        "pointer-events-none absolute z-[3] flex flex-col gap-2.5",
        isStart ? "items-start" : "items-center",
      )}
      style={{
        left: `${(x / VBW) * 100}%`,
        top: `${(y / VBH) * 100}%`,
        transform: isStart ? "translate(-15%, -50%)" : "translate(-50%, -50%)",
      }}
    >
      <div
        className={cn(
          "flex h-[52px] w-[52px] items-center justify-center rounded-2xl sm:h-16 sm:w-16",
          "border border-white/45 bg-background/40 text-primary",
          "shadow-[0_10px_36px_-18px_var(--ds-shadow),inset_0_1px_0_0_rgba(255,255,255,0.55)]",
          "backdrop-blur-xl backdrop-saturate-150 dark:border-white/14 dark:bg-white/[0.07] dark:shadow-[0_10px_36px_-18px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.08)]",
        )}
      >
        <Icon className="h-[22px] w-[22px] sm:h-6 sm:w-6" aria-hidden />
      </div>
      <span
        className={cn(
          "text-[10px] font-semibold uppercase leading-normal tracking-[0.12em] text-muted-foreground sm:text-[11px]",
          isStart && "text-left",
        )}
      >
        {label}
      </span>
    </motion.div>
  );
}
