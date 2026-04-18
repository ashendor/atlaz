"use client";

import { LandingMarketingBackdrop } from "@/components/landing/landing-marketing-backdrop";
import { LandingNav } from "@/components/landing/landing-nav";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingHowItWorks } from "@/components/landing/landing-how-it-works";
import { LandingProductShowcase } from "@/components/landing/landing-product-showcase";
import { LandingFinalCta } from "@/components/landing/landing-final-cta";

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <LandingMarketingBackdrop />
      <LandingNav />
      <main>
        <LandingHero />
        <LandingHowItWorks />
        <LandingProductShowcase />
        <LandingFinalCta />
      </main>
      <footer className="border-t border-border/70 bg-card/35 px-5 py-12 backdrop-blur-sm md:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 md:flex-row md:items-start">
          <div className="text-center md:text-left">
            <p className="text-sm font-semibold tracking-tight text-foreground">
              ATLAZ
            </p>
            <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
              AI-native supply chain finance — onboarding, compliance, and
              coordination for buyers, suppliers, and funders.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-muted-foreground">
            <a
              href="#how-it-works"
              className="transition-colors hover:text-foreground"
            >
              How it works
            </a>
            <a href="#product" className="transition-colors hover:text-foreground">
              Product
            </a>
            <a href="#cta" className="transition-colors hover:text-foreground">
              Get started
            </a>
          </div>
        </div>
        <p className="mx-auto mt-10 max-w-7xl text-center text-[11px] text-muted-foreground/80 md:text-left">
          Preview environment — configure Supabase and OpenAI for full workflows.
        </p>
      </footer>
    </div>
  );
}
