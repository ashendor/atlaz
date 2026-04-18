"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftRight,
  BadgeCheck,
  Briefcase,
  FileCheck,
  Network,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
const groups: {
  label: string;
  blurb: string;
  items: { title: string; body: string; icon: typeof Sparkles }[];
}[] = [
  {
    label: "Intelligence layer",
    blurb: "Guide counterparties with context — not scattered threads.",
    items: [
      {
        title: "AI-guided onboarding",
        body: "Stage-gated intake with evidence requests and clear progression — less status chasing across mailboxes.",
        icon: UserRoundCheck,
      },
      {
        title: "Approval intelligence",
        body: "Route limits and waivers with packet context; decisions tied to documents and covenant posture.",
        icon: BadgeCheck,
      },
    ],
  },
  {
    label: "Network & programs",
    blurb: "See relationships and fit before you allocate capacity.",
    items: [
      {
        title: "Buyer / supplier / funder mapping",
        body: "Anchor obligors and funders on one canvas — exposure and program context in one place.",
        icon: Network,
      },
      {
        title: "Program & product fit",
        body: "Match counterparties to facilities and tenors; eligibility and concentration before limits move.",
        icon: Briefcase,
      },
    ],
  },
  {
    label: "Compliance & execution",
    blurb: "Collect proof, orchestrate review, reach funding readiness.",
    items: [
      {
        title: "Document & compliance orchestration",
        body: "Filings, attestations, and policy checks in one dossier thread — handoffs stay auditable.",
        icon: FileCheck,
      },
      {
        title: "Transaction readiness",
        body: "From approved facility to funded receivable — blockers surfaced before you draw.",
        icon: ArrowLeftRight,
      },
    ],
  },
];

export function LandingFeatures() {
  const reduce = useReducedMotion();

  return (
    <section
      id="features"
      className="section-y scroll-mt-24 px-5 md:px-8 lg:px-10"
    >
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="type-eyebrow">Capabilities</p>
          <h2 className="type-h2 mx-auto mt-8 text-gradient-os">
            Built for program desks and control functions
          </h2>
          <p className="type-section-lede measure-section mx-auto mt-8">
            Everything you need to run structured supply chain finance — without
            losing the thread between credit, ops, and compliance.
          </p>
        </motion.div>

        <div className="mt-16 space-y-20 md:mt-20 md:space-y-24">
          {groups.map((group, gi) => (
            <div key={group.label}>
              <div className="mb-8 flex flex-col gap-3 border-b border-border/70 pb-8 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="type-label">{group.label}</p>
                  <h3 className="type-h3 mt-4 text-foreground">
                    {group.blurb}
                  </h3>
                </div>
                <div className="landing-section-divider hidden md:block md:w-48 lg:w-64" />
              </div>
              <div className="grid gap-5 md:grid-cols-2 md:gap-6">
                {group.items.map((item, ii) => {
                  const Icon = item.icon;
                  return (
                    <motion.article
                      key={item.title}
                      initial={reduce ? false : { opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-40px" }}
                      transition={{
                        delay: 0.05 * (gi * 2 + ii),
                        duration: 0.45,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="surface-floating group relative overflow-hidden p-6"
                    >
                      <span className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-border/80 bg-muted/50">
                        <Icon className="h-5 w-5 text-primary" />
                      </span>
                      <h4 className="type-card-title relative mt-5">
                        {item.title}
                      </h4>
                      <p className="relative mt-2 text-sm leading-relaxed text-muted-foreground">
                        {item.body}
                      </p>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
