"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  FileText,
  LayoutDashboard,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function LandingProductShowcase() {
  const reduce = useReducedMotion();

  return (
    <section
      id="product"
      className="scroll-mt-24 px-5 pb-28 pt-20 md:px-8 md:pb-36 md:pt-24 lg:px-10 lg:pb-40 lg:pt-28"
    >
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55 }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="type-eyebrow">Product</p>
          <h2 className="type-h2 mx-auto mt-8 text-gradient-os">
            One desk — documents, risk, and workflow
          </h2>
          <p className="type-section-lede measure-section mx-auto mt-8">
            A credible preview of how teams move work: structured surfaces,
            compliance context, and program state in view.
          </p>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative mt-14 md:mt-16"
        >
          <div className="surface-showcase">
            <div className="flex items-center gap-3 border-b border-border/70 px-5 py-3.5">
              <div className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/25" />
                <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/18" />
                <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/12" />
              </div>
              <div className="mx-auto rounded-lg border border-border/80 bg-muted/55 px-4 py-1 text-[11px] font-medium text-muted-foreground">
                ATLAZ · Program workspace
              </div>
            </div>

            <div className="grid lg:grid-cols-[220px_1fr]">
              <aside className="border-b border-border/60 p-4 lg:border-b-0 lg:border-r">
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Views
                </p>
                <nav className="space-y-1">
                  {[
                    { icon: LayoutDashboard, label: "Command center", active: true },
                    { icon: FileText, label: "Dossier & documents", active: false },
                    { icon: Shield, label: "Compliance", active: false },
                    { icon: Activity, label: "Approvals", active: false },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className={cn(
                        "flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm",
                        row.active
                          ? "border border-primary/25 bg-primary/10 text-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      <row.icon className="h-4 w-4 shrink-0 opacity-80" />
                      {row.label}
                    </div>
                  ))}
                </nav>
              </aside>

              <div className="p-5 md:p-8">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="type-label">Invoice discounting · Northwind cohort</p>
                    <p className="type-h3 mt-3 max-w-xl">
                      Eligibility & facility readiness
                    </p>
                  </div>
                  <div className="rounded-full border border-ds-success/30 bg-ds-success/10 px-4 py-1.5 text-xs font-semibold text-ds-success">
                    Pass · staged
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    { k: "Anchor buyer", v: "Linked" },
                    { k: "Documents", v: "Verified" },
                    { k: "Next gate", v: "Approval packet" },
                  ].map((cell) => (
                    <div
                      key={cell.k}
                      className="rounded-2xl border border-border/70 bg-muted/50 px-4 py-4"
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {cell.k}
                      </p>
                      <p className="mt-2 text-sm font-semibold text-foreground">
                        {cell.v}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 rounded-2xl border border-dashed border-border/80 bg-muted/40 p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    Open the workspace to walk the live shell — phase presets, A2UI
                    rails, and guided flows ship with the preview.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
