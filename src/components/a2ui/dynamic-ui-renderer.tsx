"use client";

import * as Sentry from "@sentry/nextjs";
import { useMemo, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import type { A2UIBlock } from "@/lib/a2ui/schema";
import { parseA2UIPayload } from "@/lib/a2ui/schema";
import type { A2UIUserAction } from "@/lib/onboarding/a2ui-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CircleDot,
  Factory,
  FileWarning,
  Landmark,
  Link2,
  Minus,
  Shield,
  Upload,
  Loader2,
} from "lucide-react";

const ease = [0.16, 1, 0.3, 1] as const;

const panelMotion = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
};

function formatUtcExpiry(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * A2UI: Maps validated JSON blocks to React.
 * Parse payloads with `parseA2UIPayload` from `lib/a2ui/schema` before rendering.
 * Supplier onboarding uses `surface="supplier"` for editable forms and uploads.
 */
export function DynamicUIRenderer({
  payload,
  className,
  onAction,
  surface = "default",
}: {
  payload: unknown;
  className?: string;
  /** When set, interactive onboarding blocks emit structured actions. */
  onAction?: (action: A2UIUserAction) => void;
  /** `onboarding`: tighter operational stack + layout transitions on updates. */
  /** `supplier`: real supplier onboarding — editable forms and uploads. */
  /** `workspace`: single-workspace auth / role surfaces (right rail). */
  surface?: "default" | "onboarding" | "supplier" | "workspace";
}) {
  let blocks: ReturnType<typeof parseA2UIPayload>;
  try {
    blocks = parseA2UIPayload(payload);
  } catch (e) {
    Sentry.captureException(e, { tags: { atlaz_domain: "a2ui_parse" } });
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        Unable to render this panel. The team has been notified.
      </div>
    );
  }
  if (blocks.length === 0) {
    return (
      <div
        className={cn(
          "glass-panel-subtle rounded-2xl border-dashed border-border p-8 type-body text-muted-foreground shadow-ds-float",
          className,
        )}
      >
        {surface === "onboarding"
          ? "Program desk is syncing this surface — profile, KYC package, dossier, and approval blocks appear as each gate completes."
          : surface === "supplier"
            ? "Nothing to show yet — start or load a case."
            : surface === "workspace"
              ? "Workspace is ready for the next action surface."
              : "Awaiting A2UI surface — connect your JSON stream to populate this panel."}
      </div>
    );
  }

  const stackGap =
    surface === "onboarding" || surface === "supplier" || surface === "workspace"
      ? "gap-4 md:gap-[18px]"
      : "gap-4 md:gap-5";

  const inner = (
    <div className={cn("flex flex-col", stackGap, className)}>
      {blocks.map((block, i) => (
        <motion.div
          key={block.id}
          layout={
            surface === "onboarding" || surface === "supplier" || surface === "workspace"
          }
          {...panelMotion}
          transition={{
            delay: i *
              (surface === "onboarding" || surface === "supplier" || surface === "workspace"
                ? 0.035
                : 0.045),
            duration:
              surface === "onboarding" || surface === "supplier" || surface === "workspace"
                ? 0.38
                : 0.4,
            ease,
            layout: { duration: 0.35, ease },
          }}
          className={
            surface === "onboarding" || surface === "supplier" || surface === "workspace"
              ? "relative"
              : undefined
          }
        >
          {surface === "onboarding" || surface === "supplier" || surface === "workspace" ? (
            <div
              className="absolute top-2 bottom-2 left-0 w-px rounded-full bg-primary/45"
              aria-hidden
            />
          ) : null}
          <div
            className={
              surface === "onboarding" || surface === "supplier" || surface === "workspace"
                ? "pl-3.5"
                : undefined
            }
          >
            <A2UIBlockView block={block} onAction={onAction} surface={surface} />
          </div>
        </motion.div>
      ))}
    </div>
  );

  if (surface === "onboarding" || surface === "supplier" || surface === "workspace") {
    return <LayoutGroup>{inner}</LayoutGroup>;
  }
  return inner;
}

const cardBase =
  "overflow-hidden border-border/80 shadow-ds-float transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-px hover:shadow-[var(--ds-shadow-float)]";

const tierRing: Record<string, string> = {
  buyer: "border-primary/30 bg-primary/10",
  supplier: "border-chart-4/30 bg-chart-4/10",
  funder: "border-ds-success/30 bg-ds-success/10",
};

/**
 * A2UI workspace_auth — right-rail auth surfaces (single `/workspace` shell).
 * Emits `workspace_auth_submit` / `workspace_auth_nav`; parent wires Supabase + bootstrap.
 */
function WorkspaceAuthBlock({
  block,
  onAction,
}: {
  block: Extract<A2UIBlock, { kind: "workspace_auth" }>;
  onAction?: (action: A2UIUserAction) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = (variant: "login" | "signup" | "forgot") => {
    setBusy(true);
    onAction?.({
      type: "workspace_auth_submit",
      variant,
      values:
        variant === "signup"
          ? { email, password, full_name: fullName, company_name: company }
          : variant === "forgot"
            ? { email }
            : { email, password },
    });
    window.setTimeout(() => setBusy(false), 1200);
  };

  if (block.variant === "verify_pending") {
    return (
      <Card className={cn("glass-panel glow-ring-soft", cardBase, "border-primary/20 bg-muted/50")}>
        <CardHeader className="space-y-1 pb-2">
          <CardTitle className="type-card-title">{block.title}</CardTitle>
          {block.subtitle ? (
            <CardDescription className="text-xs leading-relaxed">
              {block.subtitle}
            </CardDescription>
          ) : null}
        </CardHeader>
        <CardContent>
          {block.emailMasked ? (
            <p className="text-sm text-muted-foreground">{block.emailMasked}</p>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  if (block.variant === "success") {
    return (
      <Card className={cn("glass-panel glow-ring-soft", cardBase, "border-emerald-400/25 bg-emerald-500/10")}>
        <CardHeader>
          <CardTitle className="type-card-title">{block.title}</CardTitle>
          {block.subtitle ? (
            <CardDescription>{block.subtitle}</CardDescription>
          ) : null}
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className={cn("glass-panel glow-ring-soft", cardBase, "bg-muted/50")}>
      <CardHeader className="space-y-1 pb-2">
        <CardTitle className="type-card-title">{block.title}</CardTitle>
        {block.subtitle ? (
          <CardDescription className="text-xs leading-relaxed">
            {block.subtitle}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-3">
        {(block.variant === "login" ||
          block.variant === "signup" ||
          block.variant === "forgot") && (
          <div className="space-y-2">
            <label className="type-label text-muted-foreground">Email</label>
            <Input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 rounded-xl border-border/80 bg-background/60"
              placeholder="you@company.com"
            />
          </div>
        )}
        {block.variant === "signup" ? (
          <>
            <div className="space-y-2">
              <label className="type-label text-muted-foreground">Full name</label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11 rounded-xl border-border/80 bg-background/60"
                placeholder="Alex Rivera"
              />
            </div>
            <div className="space-y-2">
              <label className="type-label text-muted-foreground">Company</label>
              <Input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="h-11 rounded-xl border-border/80 bg-background/60"
                placeholder="Acme Ltd"
              />
            </div>
          </>
        ) : null}
        {(block.variant === "login" || block.variant === "signup") && (
          <div className="space-y-2">
            <label className="type-label text-muted-foreground">Password</label>
            <Input
              type="password"
              autoComplete={
                block.variant === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 rounded-xl border-border/80 bg-background/60"
            />
          </div>
        )}
        <div className="flex flex-col gap-2 pt-1">
          {block.variant === "login" && (
            <>
              <Button
                type="button"
                disabled={busy}
                className="btn-gradient-primary h-11 w-full rounded-xl"
                onClick={() => submit("login")}
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Sign in"
                )}
              </Button>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  className="text-primary underline-offset-4 hover:underline"
                  onClick={() => onAction?.({ type: "workspace_auth_nav", target: "signup" })}
                >
                  Create account
                </button>
                <span className="text-muted-foreground">·</span>
                <button
                  type="button"
                  className="text-muted-foreground underline-offset-4 hover:underline"
                  onClick={() => onAction?.({ type: "workspace_auth_nav", target: "forgot" })}
                >
                  Forgot password
                </button>
              </div>
            </>
          )}
          {block.variant === "signup" && (
            <>
              <Button
                type="button"
                disabled={busy}
                className="btn-gradient-primary h-11 w-full rounded-xl"
                onClick={() => submit("signup")}
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Create account"
                )}
              </Button>
              <button
                type="button"
                className="text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
                onClick={() => onAction?.({ type: "workspace_auth_nav", target: "login" })}
              >
                Already have an account? Sign in
              </button>
            </>
          )}
          {block.variant === "forgot" && (
            <>
              <Button
                type="button"
                disabled={busy}
                variant="secondary"
                className="h-11 w-full rounded-xl"
                onClick={() => submit("forgot")}
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Send reset link"
                )}
              </Button>
              <button
                type="button"
                className="text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
                onClick={() => onAction?.({ type: "workspace_auth_nav", target: "login" })}
              >
                Back to sign in
              </button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function DocStatusIcon({ status }: { status: string }) {
  if (status === "uploaded")
    return <CheckCircle2 className="h-4 w-4 text-emerald-400/90" />;
  if (status === "missing")
    return <FileWarning className="h-4 w-4 text-primary/85" />;
  if (status === "flagged")
    return <AlertTriangle className="h-4 w-4 text-rose-400/90" />;
  return <CircleDot className="h-4 w-4 text-primary/85" />;
}

function A2UIBlockView({
  block,
  onAction,
  surface = "default",
}: {
  block: A2UIBlock;
  onAction?: (action: A2UIUserAction) => void;
  surface?: "default" | "onboarding" | "supplier" | "workspace";
}) {
  switch (block.kind) {
    case "card":
      return (
        <Card
          className={cn(
            "glass-panel glow-ring-soft",
            cardBase,
            "bg-muted/55",
          )}
        >
          <CardHeader className="space-y-1 pb-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="type-card-title">
                  {block.title}
                </CardTitle>
                {block.subtitle ? (
                  <CardDescription className="text-xs text-muted-foreground/95">
                    {block.subtitle}
                  </CardDescription>
                ) : null}
              </div>
              <Badge
                variant="outline"
                className="border-border bg-muted/50 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground"
              >
                Live
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p className="text-foreground/[0.93]">{block.body}</p>
            {block.meta?.length ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {block.meta.map((m) => (
                  <span
                    key={m}
                    className="rounded-full border border-border/80 bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
                  >
                    {m}
                  </span>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      );
    case "summary":
      return (
        <Card className={cn("glass-panel", cardBase)}>
          <CardHeader className="pb-2">
            <CardTitle className="type-card-title">
              {block.headline}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed">
            <ul className="list-inside list-disc space-y-2 text-muted-foreground/95">
              {block.bullets.map((b) => (
                <li key={b} className="leading-relaxed">
                  {b}
                </li>
              ))}
            </ul>
            {block.footnote ? (
              <>
                <Separator className="bg-muted/65" />
                <p className="text-xs leading-relaxed text-muted-foreground/90">
                  {block.footnote}
                </p>
              </>
            ) : null}
          </CardContent>
        </Card>
      );
    case "form":
      if (block.interactive && (surface === "supplier" || surface === "workspace")) {
        return (
          <InteractiveSupplierForm block={block} onAction={onAction} />
        );
      }
      return (
        <Card className={cn("glass-panel", cardBase)}>
          <CardHeader className="pb-2">
            <CardTitle className="type-card-title">
              {block.title}
            </CardTitle>
            {block.description ? (
              <CardDescription className="text-xs">
                {block.description}
              </CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3.5">
              {block.fields.map((field) => (
                <label key={field.id} className="grid gap-1.5 text-xs font-medium">
                  <span className="text-muted-foreground/95">{field.label}</span>
                  <Input
                    readOnly
                    className="h-10 border-border bg-muted/50 text-sm shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                    defaultValue={
                      field.value !== undefined ? String(field.value) : ""
                    }
                    placeholder={field.placeholder}
                  />
                </label>
              ))}
            </div>
            <Button
              type="button"
              onClick={() => onAction?.({ type: "confirm_stage" })}
              className="btn-gradient-primary h-11 w-full rounded-xl"
            >
              {block.submitLabel ?? "Submit"}
            </Button>
          </CardContent>
        </Card>
      );
    case "approval":
      return (
        <Card
          className={cn(
            "border-emerald-400/18",
            cardBase,
            "bg-emerald-500/10",
          )}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="type-card-title">
                {block.title}
              </CardTitle>
              <Badge
                variant="outline"
                className={cn(
                  "border text-xs font-semibold uppercase tracking-[0.14em]",
                  block.risk === "high" && "border-rose-400/35 text-rose-100/95",
                  block.risk === "medium" &&
                    "border-cyan-400/28 text-foreground/95",
                  block.risk === "low" && "border-emerald-400/35 text-emerald-50/95",
                )}
              >
                {block.risk} risk
              </Badge>
            </div>
            <CardDescription
              className="font-mono text-xs uppercase tracking-[0.12em] text-muted-foreground/85"
              suppressHydrationWarning
            >
              Expires {formatUtcExpiry(block.expiresAt)} UTC
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="leading-relaxed text-muted-foreground/95">
              {block.context}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                onClick={() =>
                  onAction?.({ type: "approval_decision", decision: "approve" })
                }
                className="h-10 flex-1 rounded-xl bg-ds-success/90 text-primary-foreground shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_25%,transparent)] hover:brightness-110"
              >
                {block.actions.approve}
              </Button>
              {block.actions.requestChanges ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    onAction?.({
                      type: "approval_decision",
                      decision: "request_changes",
                    })
                  }
                  className="h-10 flex-1 rounded-xl border-cyan-400/25 bg-cyan-500/8 text-foreground hover:bg-cyan-500/12"
                >
                  {block.actions.requestChanges}
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  onAction?.({ type: "approval_decision", decision: "reject" })
                }
                className="h-10 flex-1 rounded-xl border-border bg-transparent hover:bg-muted/60"
              >
                {block.actions.reject}
              </Button>
            </div>
          </CardContent>
        </Card>
      );
    case "table":
      return (
        <Card className={cn("glass-panel", cardBase)}>
          <CardHeader className="pb-2">
            <CardTitle className="type-panel-title">
              {block.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto rounded-xl border border-border/40 bg-muted/35 p-0 backdrop-blur-sm">
            <table className="w-full min-w-[280px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border/45 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground/85">
                  {block.columns.map((c) => (
                    <th key={c} className="px-4 py-3 pr-5 font-semibold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, ri) => (
                  <tr
                    key={ri}
                    className="border-b border-border/35 transition-colors last:border-0 hover:bg-muted/32"
                  >
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        className="px-4 py-3 pr-5 font-mono text-xs text-foreground/90"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      );
    case "status_panel": {
      const TrendIcon = ({
        trend,
      }: {
        trend?: "up" | "down" | "neutral";
      }) => {
        if (trend === "up") {
          return <ArrowUpRight className="h-3.5 w-3.5 text-emerald-300/90" />;
        }
        if (trend === "down") {
          return <ArrowDownRight className="h-3.5 w-3.5 text-primary/80" />;
        }
        return <Minus className="h-3.5 w-3.5 text-muted-foreground/70" />;
      };
      return (
        <Card
          className={cn(
            "glass-panel",
            cardBase,
            "bg-muted/45",
          )}
        >
          <CardHeader className="space-y-1 pb-2">
            <CardTitle className="type-panel-title">
              {block.title}
            </CardTitle>
            {block.subtitle ? (
              <CardDescription className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground/80">
                {block.subtitle}
              </CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="grid gap-2">
            {block.metrics.map((m) => (
              <div
                key={m.label}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/75 bg-muted/55 px-3 py-2.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground/85">
                    {m.label}
                  </p>
                  {m.hint ? (
                    <p className="truncate text-xs text-muted-foreground/60">
                      {m.hint}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-sm font-medium text-foreground/95">
                    {m.value}
                  </span>
                  <TrendIcon trend={m.trend} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      );
    }
    case "entity_selector": {
      const iconFor = (id: string) => {
        if (id === "buyer") return Building2;
        if (id === "supplier") return Factory;
        return Landmark;
      };
      return (
        <div className="space-y-4">
          <div>
            <h3 className="type-card-title">
              {block.title}
            </h3>
            {block.description ? (
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground/95">
                {block.description}
              </p>
            ) : null}
          </div>
          <div className="grid gap-3">
            {block.options.map((opt, idx) => {
              const Icon = iconFor(opt.id);
              return (
                <motion.button
                  key={opt.id}
                  type="button"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06, duration: 0.35, ease }}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() =>
                    onAction?.({ type: "select_entity", entity: opt.id })
                  }
                  className={cn(
                    "group surface-floating flex w-full flex-col gap-2 p-4 text-left",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/65 text-primary shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]">
                      <Icon className="h-5 w-5" />
                    </span>
                    {opt.badge ? (
                      <Badge
                        variant="outline"
                        className="border-border bg-muted/50 text-xs font-semibold uppercase tracking-[0.14em]"
                      >
                        {opt.badge}
                      </Badge>
                    ) : null}
                  </div>
                  <div>
                    <p className="text-sm font-semibold tracking-tight">
                      {opt.label}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground/95">
                      {opt.description}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      );
    }
    case "document_collection":
      if (block.uploadable && surface === "supplier") {
        return (
          <SupplierDocumentCollection block={block} onAction={onAction} />
        );
      }
      return (
        <Card
          className={cn(
            "glass-panel",
            cardBase,
            "bg-muted/45",
          )}
        >
          <CardHeader className="pb-2">
            <CardTitle className="type-card-title">
              {block.title}
            </CardTitle>
            {block.subtitle ? (
              <CardDescription className="text-xs">
                {block.subtitle}
              </CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2.5">
              {block.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-border/75 bg-muted/65 px-3 py-2.5"
                >
                  <DocStatusIcon status={item.status} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium leading-snug">
                        {item.label}
                      </span>
                      {item.required ? (
                        <Badge
                          variant="outline"
                          className="border-border text-xs uppercase tracking-[0.12em]"
                        >
                          Required
                        </Badge>
                      ) : null}
                    </div>
                    {item.detail ? (
                      <p className="mt-1 text-xs text-muted-foreground/90">
                        {item.detail}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-dashed border-border bg-muted/55 px-4 py-8 text-center">
              <Upload className="mx-auto h-8 w-8 text-primary/80" />
              <p className="mt-3 text-xs font-medium text-foreground/90">
                Secure upload lane
              </p>
              <p className="mt-1 text-xs text-muted-foreground/90">
                {block.uploadHint ??
                  "Drop files or sync from ERP — checksum verified on ingest."}
              </p>
            </div>
            <Button
              type="button"
              onClick={() => onAction?.({ type: "confirm_stage" })}
              className="h-11 w-full rounded-xl bg-primary text-primary-foreground shadow-[var(--ds-shadow-glow-accent)]"
            >
              {block.primaryActionLabel ?? "Submit dossier for verification"}
            </Button>
          </CardContent>
        </Card>
      );
    case "relationship_graph": {
      const labelOf = (id: string) =>
        block.nodes.find((n) => n.id === id)?.label ?? id;
      return (
        <Card
          className={cn(
            "glass-panel",
            cardBase,
            "bg-emerald-500/8",
          )}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-emerald-400/90" />
              <CardTitle className="type-card-title">
                {block.title}
              </CardTitle>
            </div>
            {block.subtitle ? (
              <CardDescription className="text-xs">
                {block.subtitle}
              </CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-stretch justify-between gap-2">
              {block.nodes.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "flex min-w-[100px] flex-1 flex-col items-center rounded-2xl border px-3 py-3 text-center",
                    tierRing[n.tier ?? "buyer"],
                  )}
                >
                  <Shield className="mb-2 h-4 w-4 text-foreground/70" />
                  <p className="text-xs font-semibold leading-tight">
                    {n.label}
                  </p>
                  <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground/85">
                    {n.role}
                  </p>
                </div>
              ))}
            </div>
            <div className="space-y-2 rounded-xl border border-border/70 bg-muted/55 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Edges & attestations
              </p>
              {block.edges.map((e) => (
                <div
                  key={`${e.from}-${e.to}`}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 py-2 text-xs last:border-0"
                >
                  <span className="font-mono text-xs text-foreground/90">
                    {labelOf(e.from)} ↔ {labelOf(e.to)}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs uppercase tracking-[0.12em]",
                      e.status === "linked" &&
                        "border-emerald-400/30 text-emerald-200/95",
                      e.status === "pending" &&
                        "border-primary/28 text-foreground/95",
                      e.status === "blocked" &&
                        "border-rose-400/35 text-rose-100/95",
                    )}
                  >
                    {e.status}
                  </Badge>
                </div>
              ))}
            </div>
            {block.linkFields?.length ? (
              <div className="grid gap-3.5">
                {block.linkFields.map((field) => (
                  <label
                    key={field.id}
                    className="grid gap-1.5 text-xs font-medium"
                  >
                    <span className="text-muted-foreground/95">{field.label}</span>
                    <Input
                      readOnly
                      className="h-10 border-border bg-muted/50 text-sm"
                      defaultValue={
                        field.value !== undefined ? String(field.value) : ""
                      }
                    />
                  </label>
                ))}
              </div>
            ) : null}
            <Button
              type="button"
              onClick={() => onAction?.({ type: "confirm_stage" })}
              className="btn-gradient-primary h-11 w-full rounded-xl"
            >
              {block.submitLabel ?? "Save & validate"}
            </Button>
          </CardContent>
        </Card>
      );
    }
    case "risk_eligibility":
      return (
        <Card
          className={cn(
            "glass-panel",
            cardBase,
            "bg-rose-500/8",
          )}
        >
          <CardHeader className="pb-2">
            <CardTitle className="type-card-title">
              {block.title}
            </CardTitle>
            {block.summary ? (
              <CardDescription className="text-xs leading-relaxed">
                {block.summary}
              </CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-end justify-between gap-3 rounded-2xl border border-border bg-muted/70 px-4 py-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  {block.scoreLabel}
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-foreground">
                  {block.scoreValue}
                </p>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "border text-xs uppercase tracking-[0.14em]",
                  block.eligibility === "eligible" &&
                    "border-emerald-400/35 text-emerald-100/95",
                  block.eligibility === "conditional" &&
                    "border-primary/30 text-foreground/95",
                  block.eligibility === "blocked" &&
                    "border-rose-400/35 text-rose-100/95",
                  block.eligibility === "pending" &&
                    "border-primary/30 text-foreground/95",
                )}
              >
                {block.eligibility}
              </Badge>
            </div>
            <div className="space-y-2">
              {block.issues.map((issue, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed",
                    issue.severity === "critical" &&
                      "border-rose-500/25 bg-rose-500/10 text-rose-50/95",
                    issue.severity === "warning" &&
                      "border-border bg-muted/55 text-foreground/95",
                    issue.severity === "info" &&
                      "border-border/80 bg-muted/45 text-muted-foreground",
                  )}
                >
                  {issue.severity === "critical" ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <CircleDot className="mt-0.5 h-4 w-4 shrink-0 text-primary/80" />
                  )}
                  <span>{issue.text}</span>
                </div>
              ))}
            </div>
            <Button
              type="button"
              onClick={() =>
                surface === "supplier"
                  ? onAction?.({ type: "run_eligibility" })
                  : onAction?.({ type: "confirm_stage" })
              }
              className="h-11 w-full rounded-xl border border-border bg-muted/60 text-foreground hover:bg-muted/70"
            >
              {surface === "supplier"
                ? "Run eligibility check"
                : "Acknowledge & continue"}
            </Button>
          </CardContent>
        </Card>
      );
    case "product_cards":
      return (
        <div className="space-y-4">
          <div>
            <h3 className="type-card-title">
              {block.title}
            </h3>
            {block.description ? (
              <p className="mt-1 text-xs text-muted-foreground/95">
                {block.description}
              </p>
            ) : null}
          </div>
          <div className="space-y-3">
            {block.products.map((p) => (
              <motion.button
                key={p.id}
                type="button"
                disabled={p.eligible === false}
                whileHover={p.eligible === false ? undefined : { scale: 1.01 }}
                whileTap={p.eligible === false ? undefined : { scale: 0.99 }}
                onClick={() => {
                  if (p.eligible === false) return;
                  onAction?.({ type: "product_select", productId: p.id });
                }}
                className={cn(
                  "w-full rounded-2xl border p-4 text-left transition-colors",
                  p.selected
                    ? "border-primary/45 bg-accent/60 shadow-[var(--ds-shadow-glow-accent)]"
                    : "border-border/80 bg-muted/55 hover:border-border",
                  p.eligible === false && "cursor-not-allowed opacity-55",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{p.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground/95">
                      {p.description}
                    </p>
                  </div>
                  {p.tag ? (
                    <Badge
                      variant="outline"
                      className="shrink-0 text-xs uppercase tracking-[0.12em]"
                    >
                      {p.tag}
                    </Badge>
                  ) : null}
                </div>
              </motion.button>
            ))}
          </div>
          {block.confirmLabel != null && block.confirmLabel !== "" ? (
            <Button
              type="button"
              onClick={() => onAction?.({ type: "confirm_stage" })}
              className="btn-gradient-primary h-11 w-full rounded-xl"
            >
              {block.confirmLabel}
            </Button>
          ) : null}
        </div>
      );
    case "completion":
      return (
        <Card
          className={cn(
            "glass-panel glow-ring-soft",
            cardBase,
            "border-emerald-400/20 bg-emerald-500/12",
          )}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="type-card-title">
                {block.title}
              </CardTitle>
              {block.badge ? (
                <Badge className="border-emerald-400/30 bg-emerald-500/15 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-100">
                  {block.badge}
                </Badge>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="leading-relaxed text-foreground/95">{block.body}</p>
            <Separator className="bg-muted/65" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Next actions
              </p>
              <ul className="mt-2 space-y-2 text-xs text-muted-foreground/95">
                {block.nextActions.map((a) => (
                  <li key={a} className="flex gap-2">
                    <span className="text-primary">→</span>
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      );
    case "workspace_auth":
      return <WorkspaceAuthBlock block={block} onAction={onAction} />;
    case "workspace_notice":
      return (
        <Card
          className={cn(
            "glass-panel glow-ring-soft",
            cardBase,
            block.tone === "success" && "border-emerald-400/25 bg-emerald-500/10",
            block.tone === "warning" && "border-amber-400/25 bg-amber-500/10",
            block.tone === "info" && "border-primary/25 bg-primary/8",
          )}
        >
          <CardHeader className="pb-2">
            <CardTitle className="type-card-title">{block.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-muted-foreground">{block.body}</p>
          </CardContent>
        </Card>
      );
    default: {
      const _exhaustive: never = block;
      return _exhaustive;
    }
  }
}

function InteractiveSupplierForm({
  block,
  onAction,
}: {
  block: Extract<A2UIBlock, { kind: "form" }>;
  onAction?: (action: A2UIUserAction) => void;
}) {
  const fields = useMemo(
    () => block.fields.filter((f): f is NonNullable<typeof f> => Boolean(f?.id)),
    [block.fields],
  );

  const initial = useMemo(() => {
    const r: Record<string, string> = {};
    for (const f of fields) {
      r[f.id] =
        f.value !== undefined && f.value !== null ? String(f.value) : "";
    }
    return r;
  }, [fields]);

  const [values, setValues] = useState<Record<string, string>>(initial);

  function setField(id: string, v: string) {
    setValues((prev) => ({ ...prev, [id]: v }));
  }

  function submit() {
    if (block.id === "activate_form") {
      onAction?.({ type: "activate_case" });
      return;
    }
    const out: Record<string, string | number> = {};
    for (const f of fields) {
      const raw = values[f.id] ?? "";
      const ft = f.type ?? "text";
      if (ft === "number") {
        const n = parseFloat(raw);
        out[f.id] = Number.isFinite(n) ? n : 0;
      } else {
        out[f.id] = raw;
      }
    }
    if (block.id === "submit_approval_form") {
      const ok = (values.confirm ?? "").trim().toUpperCase() === "YES";
      if (!ok) {
        return;
      }
    }
    onAction?.({ type: "form_submit", blockId: block.id, values: out });
  }

  return (
    <Card className={cn("glass-panel", cardBase)}>
      <CardHeader className="pb-2">
        <CardTitle className="type-card-title">
          {block.title}
        </CardTitle>
        {block.description ? (
          <CardDescription className="text-xs">
            {block.description}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3.5">
          {fields.map((field) => {
            const ft = field.type ?? "text";
            return (
            <label key={field.id} className="grid gap-1.5 text-xs font-medium">
              <span className="text-muted-foreground/95">{field.label}</span>
              {ft === "select" && field.options?.length ? (
                <select
                  className="h-10 w-full rounded-md border border-border bg-muted/50 px-3 text-sm text-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                  value={values[field.id] ?? ""}
                  onChange={(e) => setField(field.id, e.target.value)}
                >
                  <option value="">Select…</option>
                  {field.options.map((opt, i) => (
                    <option
                      key={opt}
                      value={field.optionValues?.[i] ?? opt}
                    >
                      {opt}
                    </option>
                  ))}
                </select>
              ) : ft === "date" ? (
                <Input
                  className="h-10 border-border bg-muted/50 text-sm shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                  value={values[field.id] ?? ""}
                  onChange={(e) => setField(field.id, e.target.value)}
                  placeholder={field.placeholder}
                  type="date"
                />
              ) : (
                <Input
                  className="h-10 border-border bg-muted/50 text-sm shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                  value={values[field.id] ?? ""}
                  onChange={(e) => setField(field.id, e.target.value)}
                  placeholder={field.placeholder}
                  type={ft === "number" ? "number" : "text"}
                />
              )}
            </label>
            );
          })}
        </div>
        <Button
          type="button"
          onClick={submit}
          className="btn-gradient-primary h-11 w-full rounded-xl"
        >
          {block.submitLabel ?? "Submit"}
        </Button>
      </CardContent>
    </Card>
  );
}

function SupplierDocumentCollection({
  block,
  onAction,
}: {
  block: Extract<A2UIBlock, { kind: "document_collection" }>;
  onAction?: (action: A2UIUserAction) => void;
}) {
  return (
    <Card
      className={cn(
        "glass-panel",
        cardBase,
        "bg-muted/45",
      )}
    >
      <CardHeader className="pb-2">
        <CardTitle className="type-card-title">
          {block.title}
        </CardTitle>
        {block.subtitle ? (
          <CardDescription className="text-xs">
            {block.subtitle}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2.5">
          {block.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-xl border border-border/75 bg-muted/65 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <DocStatusIcon status={item.status} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium leading-snug">
                      {item.label}
                    </span>
                    {item.required ? (
                      <Badge
                        variant="outline"
                        className="border-border text-xs uppercase tracking-[0.12em]"
                      >
                        Required
                      </Badge>
                    ) : null}
                  </div>
                  {item.detail ? (
                    <p className="mt-1 text-xs text-muted-foreground/90">
                      {item.detail}
                    </p>
                  ) : null}
                </div>
              </div>
              <label className="shrink-0 cursor-pointer rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/65">
                Upload
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onAction?.({ type: "document_upload", docType: item.id, file });
                    }
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground/90">
          {block.uploadHint}
        </p>
      </CardContent>
    </Card>
  );
}
