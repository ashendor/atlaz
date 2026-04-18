"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  {
    step: "01",
    title: "Onboard participants",
    body: "Buyers, suppliers, and funders enter through structured rails — roles, programs, and scope are explicit from day one.",
  },
  {
    step: "02",
    title: "Collect & validate documents",
    body: "Evidence lands in one dossier thread — verification, exceptions, and reviewer handoffs stay traceable.",
  },
  {
    step: "03",
    title: "Map fit & approvals",
    body: "Eligibility, limits, and policy checks converge into approval packets with the context credit teams need.",
  },
  {
    step: "04",
    title: "Reach transaction readiness",
    body: "Open items and blockers surface before draw — counterparties move forward with confidence.",
  },
];

export function LandingHowItWorks() {
  const reduce = useReducedMotion();

  return (
    <section
      id="how-it-works"
      className="surface-muted-band scroll-mt-24 border-t border-border/60 px-5 pb-16 pt-24 md:px-8 md:pb-22 md:pt-32 lg:px-10"
    >
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55 }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="type-eyebrow">How it works</p>
          <h2 className="type-h2 mx-auto mt-8 text-gradient-os">
            From intake to funding readiness
          </h2>
          <p className="type-section-lede measure-section mx-auto mt-8">
            A single path your teams can run — without losing auditability.
          </p>
        </motion.div>

        <div className="relative mt-16 md:mt-20">
          <div
            className="absolute left-[22px] top-8 hidden h-[calc(100%-4rem)] w-px bg-border/70 md:left-1/2 md:block md:-translate-x-1/2"
            aria-hidden
          />
          <ol className="grid gap-10 md:grid-cols-2 md:gap-x-12 md:gap-y-14 lg:grid-cols-4 lg:gap-8">
            {steps.map((s, i) => (
              <motion.li
                key={s.step}
                initial={reduce ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className="relative flex gap-5 md:flex-col md:gap-4"
              >
                <div className="flex shrink-0 md:justify-center">
                  <span
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-2xl border text-xs font-bold tracking-tight",
                      "border-primary/30 bg-primary/12",
                      "text-primary shadow-[var(--ds-shadow-glow-accent)]",
                    )}
                  >
                    {s.step}
                  </span>
                </div>
                <div className="min-w-0 pt-0.5 md:text-center">
                  <div className="mb-2 hidden justify-center md:flex">
                    <CheckCircle2 className="h-4 w-4 text-primary/60" aria-hidden />
                  </div>
                  <h3 className="type-h3 md:text-center">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground md:text-[15px]">
                    {s.body}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
