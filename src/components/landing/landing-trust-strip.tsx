"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  BadgeCheck,
  Building2,
  FileLock2,
  GitBranch,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { icon: Building2, text: "Enterprise-ready workflows" },
  { icon: FileLock2, text: "Audit-ready compliance" },
  { icon: GitBranch, text: "Structured onboarding" },
  { icon: Users, text: "Buyer · supplier · funder coordination" },
  { icon: BadgeCheck, text: "Program governance built in" },
];

export function LandingTrustStrip() {
  const reduce = useReducedMotion();

  return (
    <section
      className="border-y border-border/60 bg-muted/35 py-10 md:py-12"
      aria-label="Trust and platform attributes"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8 lg:px-10">
        <motion.div
          initial={reduce ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5 }}
          className="flex flex-wrap items-center justify-center gap-x-10 gap-y-5 md:gap-x-14"
        >
          {items.map(({ icon: Icon, text }) => (
            <div
              key={text}
              className={cn(
                "flex max-w-[220px] items-center gap-3 text-center sm:max-w-none sm:text-left",
              )}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted/45">
                <Icon className="h-4 w-4 text-primary/90" />
              </span>
              <span className="text-xs font-medium leading-snug text-muted-foreground md:text-[13px]">
                {text}
              </span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
