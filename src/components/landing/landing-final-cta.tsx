"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { StartSupplierOnboardingButton } from "@/components/supplier/start-supplier-onboarding";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LandingFinalCta() {
  const reduce = useReducedMotion();

  return (
    <section
      id="cta"
      className="scroll-mt-24 px-5 pb-28 pt-12 md:px-8 md:pb-36 lg:px-10"
    >
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto max-w-5xl overflow-hidden rounded-[32px] border border-primary/25 bg-card/50 px-8 py-16 text-center shadow-ds-float backdrop-blur-xl md:px-16 md:py-20"
      >
        <div className="relative">
          <p className="type-eyebrow">Get started</p>
          <h2 className="type-h2 mx-auto mt-8 max-w-[48rem] text-gradient-hero">
            Run a guided supplier onboarding — or explore the workspace shell.
          </h2>
          <p className="type-section-lede measure-section mx-auto mt-8 max-w-xl">
            No credit card required for preview flows. Connect Supabase to persist
            cases in your environment.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row sm:flex-wrap">
            <StartSupplierOnboardingButton
              label="Start supplier onboarding"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-12 min-w-[220px] rounded-2xl px-8 text-base font-semibold shadow-[var(--ds-shadow-glow-accent)]",
              )}
            />
            <Link
              href="/workspace"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "group h-12 min-w-[200px] rounded-2xl border-border bg-muted/50 px-8 text-base font-medium hover:bg-muted/70",
              )}
            >
              Open workspace
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          <p className="mt-8 text-xs text-muted-foreground/90">
            Request a demo through your OpenAI-enabled environment for AI-guided
            turns in the composer.
          </p>
        </div>
      </motion.div>
    </section>
  );
}
