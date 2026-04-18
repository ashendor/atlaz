"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Marketing CTA → single workspace (`/workspace`). Case creation happens after auth + role pick.
 */
export function StartSupplierOnboardingButton({
  className,
  label = "Get started",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <Link href="/workspace" className={cn(buttonVariants({ size: "lg" }), className)}>
      {label}
    </Link>
  );
}
