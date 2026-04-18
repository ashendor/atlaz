"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  Briefcase,
  FileStack,
  LayoutDashboard,
  Menu,
  Network,
  Settings,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";
import type { EntityType } from "@/lib/onboarding/types";
import type { HeaderRiskLevel } from "@/lib/onboarding/header-metrics";
import { entityShortLabel } from "@/lib/onboarding/entity-meta";

function riskStyles(level: HeaderRiskLevel) {
  switch (level) {
    case "low":
      return "border-emerald-400/25 bg-emerald-500/10 text-emerald-100/95";
    case "moderate":
      return "border-primary/22 bg-primary/10 text-foreground/95";
    case "elevated":
      return "border-cyan-400/25 bg-cyan-500/10 text-foreground/95";
    case "high":
      return "border-rose-400/35 bg-rose-500/12 text-rose-50/95";
    default: {
      const _e: never = level;
      return _e;
    }
  }
}

export function OnboardingWorkspaceHeader({
  entityName,
  entityType,
  programLabel: _programLabel,
  riskLevel,
  progressPercent,
}: {
  entityName: string;
  entityType: EntityType | null;
  /** Reserved for future header use — hidden in guided mode to reduce clutter. */
  programLabel: string;
  riskLevel: HeaderRiskLevel;
  progressPercent: number;
}) {
  void _programLabel;
  const showRisk = riskLevel === "elevated" || riskLevel === "high";
  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="nav-shell-workspace relative z-20 flex min-h-[56px] shrink-0 flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:gap-6 md:px-6"
    >
      <div className="hairline-top absolute top-0 right-0 left-0 opacity-50" />
      <div className="pointer-events-none absolute bottom-0 right-0 left-0 h-px bg-border/40" />
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Sheet>
          <SheetTrigger
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              "md:hidden",
            )}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-[min(100%,320px)] border-border/80 bg-popover/95 p-0 shadow-ds-float backdrop-blur-2xl"
          >
            <div className="border-b border-border/70 px-4 py-4">
              <p className="text-sm font-semibold tracking-tight">ATLAZ</p>
              <p className="type-secondary">Supply chain finance</p>
            </div>
            <nav className="flex flex-col gap-1 p-3">
              {[
                { href: "/workspace", label: "Command center", icon: LayoutDashboard },
                { href: "/workspace", label: "Program onboarding", icon: UserPlus },
                { href: "/workspace", label: "Programs", icon: Briefcase },
                { href: "/workspace", label: "Payables & funding", icon: ArrowLeftRight },
                { href: "/workspace", label: "KYC vault", icon: FileStack },
                { href: "/workspace", label: "Risk & compliance", icon: ShieldCheck },
                { href: "/workspace", label: "Counterparty network", icon: Network },
                { href: "/workspace", label: "Admin", icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted/55 hover:text-foreground"
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </SheetContent>
        </Sheet>
        <Link
          href="/"
          className="group hidden shrink-0 items-center gap-2 md:flex"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/80 bg-muted/55 shadow-[var(--ds-shadow-glow-accent)]">
            <Sparkles className="h-4 w-4 text-primary" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-tight text-gradient-os">
              ATLAZ
            </p>
            <p className="type-label opacity-90">
              Supply chain finance
            </p>
          </div>
        </Link>
        <div className="min-w-0 flex-1 md:border-l md:border-border/80 md:pl-5">
          <p className="truncate text-lg font-semibold tracking-tight text-foreground/95">
            {entityName}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-border bg-white/[0.04] text-xs font-semibold uppercase tracking-wide"
            >
              {entityType ? entityShortLabel[entityType] : "Role not set"}
            </Badge>
            {showRisk ? (
              <Badge variant="outline" className={cn("text-xs", riskStyles(riskLevel))}>
                Risk · {riskLevel}
              </Badge>
            ) : null}
          </div>
        </div>
      </div>
      <div className="flex w-full items-center gap-3 md:ml-auto md:w-auto md:max-w-xl">
        <ThemeToggle className="shrink-0" />
        <div className="min-w-0 flex-1 md:w-72">
          <div className="type-label flex items-center justify-between">
            <span>Progress</span>
            <span className="font-mono tabular-nums text-foreground/90 transition-colors duration-300">
              {progressPercent}%
            </span>
          </div>
          <div className="onboarding-progress-track mt-1.5">
            <motion.div
              className="onboarding-progress-fill"
              initial={false}
              animate={{ width: `${progressPercent}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 22 }}
            />
          </div>
        </div>
      </div>
    </motion.header>
  );
}
