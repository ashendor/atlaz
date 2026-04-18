"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { ArrowRight, Shield } from "lucide-react";
import { StartSupplierOnboardingButton } from "@/components/supplier/start-supplier-onboarding";
import { LandingHeroVisual } from "@/components/landing/landing-hero-visual";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

export function LandingHero() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 48]);

  return (
    <section
      ref={ref}
      className="section-y relative overflow-hidden px-5 pt-10 md:px-8 md:pt-14 lg:px-10"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.28fr)] lg:gap-16 lg:gap-y-12">
        <motion.div style={{ y }} className="max-w-[680px] lg:max-w-none">
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
            className="type-eyebrow"
          >
            Less paperwork, faster pay
          </motion.p>
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04, duration: 0.55, ease }}
            className="type-h1 mt-10 text-gradient-hero lg:mt-12"
          >
            Get paid{" "}
            <span className="text-gradient-hero-accent">faster</span> with less
            busywork.
          </motion.h1>
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.55, ease }}
            className="type-hero-lede mt-10 lg:mt-12"
          >
            Keep invoices and messages in one place so you spend less time on
            admin.
          </motion.p>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16, duration: 0.55, ease }}
            className="mt-12 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center lg:mt-14"
          >
            <StartSupplierOnboardingButton
              label="Get started"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-12 rounded-2xl px-8 text-base font-semibold shadow-[var(--ds-shadow-glow-accent)]",
              )}
            />
            <Link
              href="/workspace"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "group h-12 rounded-2xl border-border bg-muted/45 px-7 text-base font-medium hover:bg-muted/65",
              )}
            >
              Try it now
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.28, duration: 0.5 }}
            className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground"
          >
            <span className="inline-flex items-center gap-2">
              <Shield className="h-4 w-4 shrink-0 text-primary/80" />
              Know where things stand—without the runaround
            </span>
          </motion.div>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.65, ease }}
          className="relative lg:justify-self-end"
        >
          <LandingHeroVisual />
        </motion.div>
      </div>
    </section>
  );
}
