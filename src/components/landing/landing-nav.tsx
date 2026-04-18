"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { StartSupplierOnboardingButton } from "@/components/supplier/start-supplier-onboarding";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

const navLink =
  "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";

export function LandingNav() {
  return (
    <header className="nav-shell sticky top-0 z-50">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-5 md:px-10 lg:px-12">
        <Link href="/" className="group flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border/80 bg-muted/50 shadow-[var(--ds-shadow-glow-accent)] transition-[box-shadow,transform] duration-300 group-hover:shadow-[0_0_52px_-8px_color-mix(in_oklab,var(--primary)_45%,transparent)]">
            <Sparkles className="h-[18px] w-[18px] text-primary" />
          </span>
          <div className="leading-tight">
            <span className="block text-[15px] font-bold tracking-tight text-foreground">
              ATLAZ
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Supply chain finance
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          <a href="#how-it-works" className={navLink}>
            How it works
          </a>
          <a href="#product" className={navLink}>
            Product
          </a>
          <a href="#cta" className={navLink}>
            Get started
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Badge
            variant="outline"
            className="hidden border-border/80 bg-muted/40 text-[10px] font-medium uppercase tracking-wider text-muted-foreground sm:inline-flex"
          >
            Preview
          </Badge>
          <ThemeToggle />
          <StartSupplierOnboardingButton
            label="Get started"
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "h-9 rounded-full px-4 text-xs font-semibold shadow-[var(--ds-shadow-glow-accent)] sm:h-10 sm:px-5 sm:text-sm",
            )}
          />
        </div>
      </div>
    </header>
  );
}
