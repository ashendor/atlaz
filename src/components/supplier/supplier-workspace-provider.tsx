"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AgentStreamProvider,
  useAgentStream,
} from "@/components/workspace/agent-stream-provider";
import { createSupplierAgentWorkspace } from "@/lib/ag-ui/initial-state";
import type { A2UIUserAction } from "@/lib/onboarding/a2ui-actions";
import type { AgentWorkspaceState } from "@/lib/ag-ui/types";
import { buildSupplierCaseA2UI } from "@/lib/a2ui/build-supplier-case-a2ui";
import type { SupplierCaseFull } from "@/types/supplier-onboarding";
import {
  conversationMessagesFromSupplierEvents,
  latestActivitySummaryFromEvents,
  type SupplierEventRow,
} from "@/lib/events/supplier-narration";
import { supplierStageMeta } from "@/lib/supplier/stage-meta";
import { readApiError } from "@/lib/supplier/api-client";

type LoadStatus = "idle" | "loading" | "ready" | "error";

type ActionBanner = { kind: "success" | "error"; message: string } | null;

type CaseApiPayload = SupplierCaseFull & {
  buyers: { id: string; legal_name: string }[];
  events: SupplierEventRow[];
  latestActivitySummary: string | null;
};

type Ctx = {
  caseId: string;
  full: SupplierCaseFull | null;
  loadStatus: LoadStatus;
  loadError: string | null;
  actionBanner: ActionBanner;
  dismissActionBanner: () => void;
  /** `silent` refetches without full-page loading (keeps chat mounted). */
  refresh: (opts?: { silent?: boolean }) => Promise<void>;
  onA2UIAction: (action: A2UIUserAction) => void;
  busy: boolean;
};

const SupplierWorkspaceContext = createContext<Ctx | null>(null);

export function useSupplierWorkspace() {
  const c = useContext(SupplierWorkspaceContext);
  if (!c) throw new Error("useSupplierWorkspace requires provider");
  return c;
}

function buildHydratedState(data: CaseApiPayload): AgentWorkspaceState {
  const base = createSupplierAgentWorkspace();
  const full: SupplierCaseFull = {
    case: data.case,
    supplier: data.supplier,
    buyer: data.buyer,
    documents: data.documents,
    eligibility: data.eligibility,
    latestApprovalTask: data.latestApprovalTask,
  };
  const messages = conversationMessagesFromSupplierEvents(data.events ?? []);
  const blocks = buildSupplierCaseA2UI(full, data.buyers ?? []);
  const activitySummary =
    data.latestActivitySummary ??
    latestActivitySummaryFromEvents(data.events ?? []) ??
    null;
  return {
    ...base,
    messages,
    a2uiBlocks: blocks,
    a2uiRailVisible: blocks.length > 0,
    activitySummary,
    agentPhase: "idle",
  };
}

/**
 * Real supplier onboarding: case state and transcript from Supabase via API.
 * Right rail A2UI is always `buildSupplierCaseA2UI` output (structured payloads only).
 */
export function SupplierWorkspaceProvider({
  caseId,
  children,
}: {
  caseId: string;
  children: React.ReactNode;
}) {
  return (
    <AgentStreamProvider createInitialWorkspace={createSupplierAgentWorkspace}>
      <SupplierWorkspaceInner caseId={caseId}>{children}</SupplierWorkspaceInner>
    </AgentStreamProvider>
  );
}

function SupplierWorkspaceInner({
  caseId,
  children,
}: {
  caseId: string;
  children: React.ReactNode;
}) {
  const { dispatch } = useAgentStream();
  const [full, setFull] = useState<SupplierCaseFull | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("idle");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<ActionBanner>(null);

  const dismissActionBanner = useCallback(() => setActionBanner(null), []);

  const refresh = useCallback(
    async (opts?: { silent?: boolean }) => {
      const silent = opts?.silent ?? false;
      if (!silent) {
        setLoadStatus("loading");
        setLoadError(null);
      }
      try {
        const res = await fetch(`/api/supplier/cases/${caseId}`);
        if (!res.ok) {
          const msg = await readApiError(res);
          throw new Error(msg);
        }
        const data = (await res.json()) as CaseApiPayload;
        setFull({
          case: data.case,
          supplier: data.supplier,
          buyer: data.buyer,
          documents: data.documents,
          eligibility: data.eligibility,
          latestApprovalTask: data.latestApprovalTask,
        });
        dispatch({
          kind: "workspace_hydrate",
          state: buildHydratedState(data),
        });
        setLoadStatus("ready");
        setLoadError(null);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load case";
        if (silent) {
          setActionBanner({ kind: "error", message: msg });
        } else {
          setLoadError(msg);
          setLoadStatus("error");
          dispatch({
            kind: "workspace_hydrate",
            state: {
              ...createSupplierAgentWorkspace(),
              activitySummary: msg,
            },
          });
        }
      }
    },
    [caseId, dispatch],
  );

  useEffect(() => {
    void refresh();
  }, [caseId, refresh]);

  const onA2UIAction = useCallback(
    async (action: A2UIUserAction) => {
      if (!action || typeof action !== "object" || !("type" in action)) return;
      if (busy) return;
      setBusy(true);
      setActionBanner(null);
      dispatch({ kind: "agent_phase", phase: "tool_running" });
      try {
        if (action.type === "form_submit") {
          if (action.blockId === "supplier_profile") {
            const v = action.values;
            const res = await fetch(`/api/supplier/cases/${caseId}/profile`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                legal_name: String(v.legal_name ?? ""),
                country: String(v.country ?? ""),
                lei: v.lei ? String(v.lei) : undefined,
                tax_id: v.tax_id ? String(v.tax_id) : undefined,
                annual_invoice_volume_usd: Number(
                  v.annual_invoice_volume_usd ?? 0,
                ),
              }),
            });
            if (!res.ok) throw new Error(await readApiError(res));
            setActionBanner({ kind: "success", message: "Company details saved." });
          } else if (action.blockId === "buyer_link_form") {
            const id = String(action.values.buyer_entity_id ?? "");
            if (!id) throw new Error("Choose a buyer");
            const res = await fetch(`/api/supplier/cases/${caseId}/buyer`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ buyerEntityId: id }),
            });
            if (!res.ok) throw new Error(await readApiError(res));
            setActionBanner({ kind: "success", message: "Buyer linked." });
          } else if (action.blockId === "submit_approval_form") {
            const res = await fetch(`/api/supplier/cases/${caseId}/approval`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "submit" }),
            });
            if (!res.ok) throw new Error(await readApiError(res));
            setActionBanner({ kind: "success", message: "Submitted for approval." });
          } else if (action.blockId === "activate_form") {
            const res = await fetch(`/api/supplier/cases/${caseId}/activate`, {
              method: "POST",
            });
            if (!res.ok) throw new Error(await readApiError(res));
            setActionBanner({ kind: "success", message: "Program activated." });
          }
        } else if (action.type === "document_upload") {
          const fd = new FormData();
          fd.append("docType", action.docType);
          fd.append("file", action.file);
          const res = await fetch(`/api/supplier/cases/${caseId}/documents`, {
            method: "POST",
            body: fd,
          });
          if (!res.ok) throw new Error(await readApiError(res));
          setActionBanner({ kind: "success", message: "Document uploaded." });
        } else if (action.type === "run_eligibility") {
          const res = await fetch(`/api/supplier/cases/${caseId}/eligibility`, {
            method: "POST",
          });
          if (!res.ok) throw new Error(await readApiError(res));
          setActionBanner({ kind: "success", message: "Eligibility updated." });
        } else if (action.type === "approval_decision") {
          const res = await fetch(`/api/supplier/cases/${caseId}/approval`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action:
                action.decision === "approve"
                  ? "approve"
                  : action.decision === "reject"
                    ? "reject"
                    : "reject",
              notes: "",
            }),
          });
          if (!res.ok) throw new Error(await readApiError(res));
          setActionBanner({ kind: "success", message: "Decision recorded." });
        } else if (action.type === "activate_case") {
          const res = await fetch(`/api/supplier/cases/${caseId}/activate`, {
            method: "POST",
          });
          if (!res.ok) throw new Error(await readApiError(res));
          setActionBanner({ kind: "success", message: "Program activated." });
        }
        await refresh({ silent: true });
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Something went wrong.";
        setActionBanner({ kind: "error", message: msg });
      } finally {
        setBusy(false);
        dispatch({ kind: "agent_phase", phase: "idle" });
      }
    },
    [busy, caseId, dispatch, refresh],
  );

  const value = useMemo<Ctx>(
    () => ({
      caseId,
      full,
      loadStatus,
      loadError,
      actionBanner,
      dismissActionBanner,
      refresh,
      onA2UIAction,
      busy,
    }),
    [
      caseId,
      full,
      loadStatus,
      loadError,
      actionBanner,
      dismissActionBanner,
      refresh,
      onA2UIAction,
      busy,
    ],
  );

  return (
    <SupplierWorkspaceContext.Provider value={value}>
      {children}
    </SupplierWorkspaceContext.Provider>
  );
}

export function useSupplierStageStripProps(full: SupplierCaseFull | null) {
  return useMemo(() => {
    if (!full) {
      return { step: 1, total: 8, title: "Loading…", next: null as string | null };
    }
    const m = supplierStageMeta(full.case.stage);
    const order = [
      "profile",
      "documents",
      "buyer_link",
      "eligibility",
      "review_submit",
      "approval_pending",
      "active",
    ] as const;
    const i = order.indexOf(full.case.stage as (typeof order)[number]);
    const nextKey = i >= 0 && i < order.length - 1 ? order[i + 1] : null;
    const nextTitles: Record<string, string> = {
      documents: "Documents",
      buyer_link: "Buyer link",
      eligibility: "Eligibility",
      review_submit: "Review",
      approval_pending: "Approval",
      active: "Done",
    };
    return {
      step: m.step,
      total: m.total,
      title: m.title,
      next: nextKey ? nextTitles[nextKey] ?? null : null,
    };
  }, [full]);
}
