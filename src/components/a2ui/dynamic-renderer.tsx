"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { DynamicUIAction } from "@/lib/a2ui/dynamic/actions";
import { parseDynamicBlocks } from "@/lib/a2ui/dynamic/parse";
import type {
  DynamicBlock,
  DynamicField,
  FormBlock,
} from "@/lib/a2ui/dynamic/types";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  FileUp,
  Link2,
  Upload,
} from "lucide-react";

const ease = [0.16, 1, 0.3, 1] as const;

const cardBase =
  "overflow-hidden border-border shadow-ds-float";

const itemMotion = {
  initial: { opacity: 0, y: 10, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -6, filter: "blur(2px)" },
};

function formatUtc(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function DynamicRenderer({
  payload,
  onAction,
  className,
}: {
  /** Raw JSON from an agent — validated at runtime. */
  payload: unknown;
  onAction?: (action: DynamicUIAction) => void;
  className?: string;
}) {
  const blocks = useMemo(() => parseDynamicBlocks(payload), [payload]);

  if (blocks.length === 0) {
    return (
      <div
        className={cn(
          "empty-state-ambient px-8 py-10 text-sm leading-relaxed text-muted-foreground/95",
          className,
        )}
      >
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground/80">
          Awaiting payload
        </p>
        <p className="mt-3">
          No valid A2UI blocks — expected a{" "}
          <code className="font-mono text-xs text-foreground/85">type</code>
          -discriminated JSON array (or{" "}
          <code className="font-mono text-xs text-foreground/85">
            &#123; blocks: [] &#125;
          </code>
          ).
        </p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-4 md:gap-5", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        {blocks.map((block, i) => (
          <motion.div
            key={block.id}
            layout
            {...itemMotion}
            transition={{ delay: i * 0.04, duration: 0.38, ease }}
          >
            <BlockView block={block} onAction={onAction} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function BlockView({
  block,
  onAction,
}: {
  block: DynamicBlock;
  onAction?: (action: DynamicUIAction) => void;
}) {
  switch (block.type) {
    case "form":
      return (
        <FormBlockView key={block.id} block={block} onAction={onAction} />
      );
    case "document_checklist":
      return (
        <Card className={cn("glass-panel", cardBase)}>
          <CardHeader className="pb-2">
            <CardTitle className="type-card-title">
              {block.title}
            </CardTitle>
            {block.subtitle ? (
              <CardDescription>{block.subtitle}</CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-2">
            {block.items.map((it) => (
              <div
                key={it.id}
                className="flex items-start gap-2 rounded-xl border border-border/75 bg-muted/55 px-3 py-2"
              >
                <ChecklistGlyph status={it.status} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{it.label}</span>
                    {it.required ? (
                      <Badge variant="outline" className="text-[9px] uppercase">
                        Required
                      </Badge>
                    ) : null}
                  </div>
                  {it.detail ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">{it.detail}</p>
                  ) : null}
                </div>
              </div>
            ))}
            <Button
              type="button"
              className="mt-2 w-full rounded-xl"
              variant="secondary"
              onClick={() =>
                onAction?.({ action: "checklist_ack", blockId: block.id })
              }
            >
              {block.primaryActionLabel ?? "Continue"}
            </Button>
          </CardContent>
        </Card>
      );
    case "upload_panel":
      return (
        <UploadPanelView block={block} onAction={onAction} />
      );
    case "relationship_card":
      return (
        <Card className={cn("glass-panel", cardBase)}>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-primary/90" />
              <CardTitle className="type-card-title">{block.title}</CardTitle>
            </div>
            {block.subtitle ? (
              <CardDescription>{block.subtitle}</CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {block.nodes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-border bg-muted/65 px-3 py-2 text-center"
                >
                  <p className="text-xs font-semibold">{n.label}</p>
                  <p className="text-[9px] uppercase tracking-wider text-muted-foreground">
                    {n.role}
                  </p>
                </div>
              ))}
            </div>
            {block.edges?.length ? (
              <div className="space-y-1 rounded-xl border border-border/70 bg-muted/50 p-2">
                {block.edges.map((e, idx) => (
                  <div
                    key={`${e.from}-${e.to}-${idx}`}
                    className="flex justify-between text-xs font-mono"
                  >
                    <span>
                      {e.from} → {e.to}
                    </span>
                    {e.status ? (
                      <Badge variant="outline" className="text-[9px] uppercase">
                        {e.status}
                      </Badge>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      );
    case "risk_summary":
      return (
        <Card className={cn("glass-panel", cardBase)}>
          <CardHeader className="pb-2">
            <CardTitle className="type-card-title">{block.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {block.scoreLabel ? (
              <div className="flex items-end justify-between rounded-xl border border-border/80 bg-muted/65 px-3 py-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {block.scoreLabel}
                </span>
                <span className="font-mono text-xl font-semibold">{block.scoreValue}</span>
              </div>
            ) : null}
            {block.metrics.map((m) => (
              <div
                key={m.label}
                className="flex items-center justify-between gap-2 border-b border-white/[0.05] py-2 text-xs last:border-0"
              >
                <div>
                  <p className="font-medium">{m.label}</p>
                  {m.hint ? (
                    <p className="text-xs text-muted-foreground">{m.hint}</p>
                  ) : null}
                </div>
                <span className="font-mono text-sm">{m.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      );
    case "eligibility":
      return (
        <Card className={cn("glass-panel", cardBase)}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="type-card-title">{block.title}</CardTitle>
              <Badge
                variant="outline"
                className={cn(
                  block.status === "eligible" && "border-emerald-400/40 text-emerald-100",
                  block.status === "conditional" &&
                    "border-primary/35 text-foreground/90",
                  block.status === "blocked" && "border-rose-400/40 text-rose-100",
                )}
              >
                {block.status}
              </Badge>
            </div>
            {block.summary ? (
              <CardDescription>{block.summary}</CardDescription>
            ) : null}
          </CardHeader>
          {block.bullets?.length ? (
            <CardContent>
              <ul className="list-inside list-disc space-y-1 text-xs text-muted-foreground">
                {block.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </CardContent>
          ) : null}
        </Card>
      );
    case "approval":
      return (
        <Card className={cn("glass-panel border-emerald-400/15", cardBase)}>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="type-card-title">{block.title}</CardTitle>
              {block.riskLevel ? (
                <Badge variant="outline" className="text-[9px] uppercase">
                  {block.riskLevel} risk
                </Badge>
              ) : null}
            </div>
            <p className="font-mono text-xs text-muted-foreground" suppressHydrationWarning>
              Expires {formatUtc(block.expiresAt)} UTC
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">{block.context}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                className="flex-1 rounded-xl"
                onClick={() => onAction?.({ action: "approve", blockId: block.id })}
              >
                {block.actions.approve}
              </Button>
              {block.actions.requestChanges ? (
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 rounded-xl border-primary/25"
                  onClick={() =>
                    onAction?.({ action: "request_changes", blockId: block.id })
                  }
                >
                  {block.actions.requestChanges}
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={() => onAction?.({ action: "reject", blockId: block.id })}
              >
                {block.actions.reject}
              </Button>
            </div>
          </CardContent>
        </Card>
      );
    case "success_summary":
      return (
        <Card className={cn("glass-panel border-emerald-400/20", cardBase)}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-[16px] font-semibold">{block.title}</CardTitle>
              {block.badge ? (
                <Badge className="bg-emerald-500/15 text-emerald-100">{block.badge}</Badge>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="leading-relaxed text-foreground/95">{block.body}</p>
            {block.nextSteps?.length ? (
              <>
                <Separator className="bg-muted/65" />
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  {block.nextSteps.map((s) => (
                    <li key={s} className="flex gap-2">
                      <span className="text-primary">→</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </CardContent>
        </Card>
      );
    default: {
      const _ex: never = block;
      return _ex;
    }
  }
}

function ChecklistGlyph({ status }: { status: string }) {
  if (status === "complete")
    return <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-400/90" />;
  if (status === "error")
    return <AlertTriangle className="mt-0.5 h-4 w-4 text-rose-400/90" />;
  if (status === "in_review")
    return <CircleDot className="mt-0.5 h-4 w-4 text-primary/85" />;
  return <CircleDot className="mt-0.5 h-4 w-4 text-muted-foreground/70" />;
}

function fieldDefaults(fields: DynamicField[]) {
  const o: Record<string, string | number | undefined> = {};
  for (const f of fields) {
    o[f.id] = f.value;
  }
  return o;
}

function FormBlockView({
  block,
  onAction,
}: {
  block: FormBlock;
  onAction?: (action: DynamicUIAction) => void;
}) {
  const [values, setValues] = useState(() => fieldDefaults(block.fields));

  const setField = useCallback((id: string, v: string | number) => {
    setValues((prev) => ({ ...prev, [id]: v }));
  }, []);

  const submit = useCallback(() => {
    onAction?.({ action: "submit", blockId: block.id, fieldValues: { ...values } });
  }, [block.id, onAction, values]);

  return (
    <Card className={cn("glass-panel", cardBase)}>
      <CardHeader className="pb-2">
        <CardTitle className="type-card-title">{block.title}</CardTitle>
        {block.description ? (
          <CardDescription>{block.description}</CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-3.5">
        {block.fields.map((field) => (
          <label key={field.id} className="grid gap-1.5 text-xs font-medium">
            <span className="text-muted-foreground">{field.label}</span>
            <FieldInput field={field} value={values[field.id]} onChange={setField} />
          </label>
        ))}
        <Button
          type="button"
          className="focus-ring-premium btn-gradient-primary h-11 w-full rounded-xl border-0 text-sm font-semibold active:scale-[0.99]"
          onClick={submit}
        >
          {block.submitLabel ?? "Submit"}
        </Button>
      </CardContent>
    </Card>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: DynamicField;
  value: string | number | undefined;
  onChange: (id: string, v: string | number) => void;
}) {
  const common =
    "border-border bg-muted/48 text-sm shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-[border-color,box-shadow] duration-200 focus-visible:border-primary/28 focus-visible:ring-1 focus-visible:ring-primary/22";

  if (field.type === "textarea") {
    return (
      <Textarea
        value={value != null ? String(value) : ""}
        placeholder={field.placeholder}
        onChange={(e) => onChange(field.id, e.target.value)}
        className={cn(common, "min-h-[88px]")}
      />
    );
  }

  if (field.type === "select" && field.options?.length) {
    return (
      <select
        className={cn(
          common,
          "flex h-10 w-full rounded-lg border px-2.5 py-2 text-sm outline-none focus-visible:outline-none",
        )}
        value={value != null ? String(value) : field.options[0]}
        onChange={(e) => onChange(field.id, e.target.value)}
      >
        {field.options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }

  return (
    <Input
      type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
      value={value != null ? String(value) : ""}
      placeholder={field.placeholder}
      onChange={(e) => {
        const raw = e.target.value;
        if (field.type === "number") {
          const n = parseFloat(raw);
          onChange(field.id, Number.isFinite(n) ? n : 0);
        } else {
          onChange(field.id, raw);
        }
      }}
      className={cn(common, "h-10")}
    />
  );
}

function UploadPanelView({
  block,
  onAction,
}: {
  block: Extract<DynamicBlock, { type: "upload_panel" }>;
  onAction?: (action: DynamicUIAction) => void;
}) {
  return (
    <Card className={cn("glass-panel", cardBase)}>
      <CardHeader className="pb-2">
        <CardTitle className="type-card-title">{block.title}</CardTitle>
        {block.hint ? <CardDescription>{block.hint}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <label className="group/up flex cursor-pointer flex-col items-center rounded-2xl border border-dashed border-border bg-muted/58 px-4 py-10 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-[border-color,background-color,box-shadow] duration-300 hover:border-primary/25 hover:bg-muted/48 hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_0_40px_-20px_color-mix(in_oklab,var(--primary)_20%,transparent)]">
          <Upload className="mx-auto h-8 w-8 text-primary/85" />
          <p className="mt-3 text-xs font-medium text-foreground/90">
            Drop files or browse
          </p>
          {block.accept ? (
            <p className="mt-1 font-mono text-xs text-muted-foreground">{block.accept}</p>
          ) : null}
          <input
            type="file"
            className="sr-only"
            accept={block.accept}
            multiple
            onChange={(e) => {
              const n = e.target.files?.length ?? 0;
              onAction?.({ action: "upload", blockId: block.id, fileCount: n });
            }}
          />
        </label>
        <Button
          type="button"
          variant="secondary"
          className="mt-3 w-full rounded-xl"
          onClick={() =>
            onAction?.({ action: "upload", blockId: block.id, fileCount: 0 })
          }
        >
          <FileUp className="mr-2 h-4 w-4" />
          {block.primaryActionLabel ?? "Upload"}
        </Button>
      </CardContent>
    </Card>
  );
}
