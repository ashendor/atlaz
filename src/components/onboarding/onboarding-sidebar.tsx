"use client";

import Link from "next/link";
import { Briefcase, LayoutDashboard, Sparkles, UserPlus } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/", label: "Home", icon: LayoutDashboard, active: false },
  { href: "/workspace", label: "Onboarding", icon: UserPlus, active: true },
  { href: "/workspace", label: "Programs", icon: Briefcase, active: false },
];

export function OnboardingSidebar() {
  // Left rail: fills main row height; does not scroll the page — nav uses ScrollArea only.
  return (
    <motion.aside
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="surface-sidebar relative hidden h-full min-h-0 w-[272px] shrink-0 flex-col overflow-hidden md:flex"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-primary/[0.035]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute top-0 bottom-0 left-0 w-px bg-border/55"
        aria-hidden
      />
      <div className="flex items-center justify-between px-4 pt-5 pb-3">
        <span className="type-label text-muted-foreground/90">
          ATLAZ SCF
        </span>
        <Badge
          variant="outline"
          className="border-border/80 bg-muted/45 font-mono text-xs font-medium text-muted-foreground"
        >
          SCF
        </Badge>
      </div>
      <Separator className="bg-border/55" />
      <ScrollArea className="min-h-0 flex-1 px-2.5 pt-4 pb-6">
        <p className="type-label mb-3 px-2 text-muted-foreground/85">
          Menu
        </p>
        <div className="space-y-0.5">
          {nav.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  delay: idx * 0.03,
                  duration: 0.35,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <Link
                  href={item.href}
                  className={cn(
                    "nav-item-surface group/nav relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm leading-snug focus-visible:outline-none",
                    item.active
                      ? "bg-muted/65 text-foreground shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1),0_10px_32px_-18px_rgba(0,0,0,0.5)]"
                      : "text-muted-foreground hover:bg-muted/52 hover:text-foreground hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_5%,transparent)]",
                    "focus-ring-premium",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-full transition-opacity duration-200",
                      item.active
                        ? "bg-primary opacity-100"
                        : "bg-primary/70 opacity-0 group-hover/nav:opacity-45",
                    )}
                  />
                  <Icon
                    className={cn(
                      "relative h-[18px] w-[18px] shrink-0 transition-[color,transform] duration-200",
                      item.active
                        ? "text-primary"
                        : "text-muted-foreground/80 group-hover/nav:text-foreground/90",
                    )}
                  />
                  <span className="relative truncate font-medium tracking-[-0.01em]">
                    {item.label}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
        <div className="glass-panel-subtle mt-8 rounded-2xl border-border/75 p-3.5 shadow-[0_16px_40px_-28px_rgba(0,0,0,0.55)]">
          <p className="type-label flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-primary/90" />
            Tips
          </p>
          <p className="mt-2 type-secondary">
            Follow the messages on the left. Forms and choices open on the right when
            it’s your turn.
          </p>
        </div>
      </ScrollArea>
    </motion.aside>
  );
}
