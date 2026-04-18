"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AgentStreamProvider,
  useAgentStream,
} from "@/components/workspace/agent-stream-provider";
import type { A2UIUserAction } from "@/lib/onboarding/a2ui-actions";
import {
  buildDocumentToRelationshipSequence,
  buildProductToApprovalSequence,
  buildRelationshipToRiskSequence,
  buildRiskToProductSequence,
  concatTimed,
  expandOnboardingLifecycleEvent,
} from "@/lib/onboarding/ag-ui/expand-lifecycle-event";
import { buildOnboardingA2UI } from "@/lib/onboarding/build-a2ui";
import { entityDisplayName } from "@/lib/onboarding/entity-meta";
import {
  createOnboardingAgentWorkspace,
  defaultOnboardingFriction,
} from "@/lib/onboarding/initial-workspace";
import { toolsForOnboardingStage } from "@/lib/onboarding/onboarding-tools";
import { resolveScfProgramLabel } from "@/lib/onboarding/program-label";
import { onboardingStageTitle } from "@/lib/onboarding/stage-labels";
import type {
  EntityType,
  OnboardingFriction,
  OnboardingStageId,
} from "@/lib/onboarding/types";
import {
  onboardingProgressPercent,
  onboardingRiskLevel,
  type HeaderRiskLevel,
} from "@/lib/onboarding/header-metrics";
import type { TimedAgentEvent } from "@/lib/ag-ui/types";

const STAGE_CONFIRM: Record<
  number,
  | ((
      correlationId: string,
      entity: EntityType | null,
      friction: OnboardingFriction,
    ) => TimedAgentEvent[])
  | undefined
> = {
  2: (cid, ent) => {
    if (!ent) return [];
    return expandOnboardingLifecycleEvent({
      kind: "form_submitted",
      entity: ent,
      correlationId: cid,
    });
  },
  3: (cid, _ent, friction) =>
    buildDocumentToRelationshipSequence(cid, friction),
  4: (cid) => buildRelationshipToRiskSequence(cid),
  5: (cid, _ent, friction) => buildRiskToProductSequence(cid, friction),
  6: (cid) => buildProductToApprovalSequence(cid),
};

type OnboardingContextValue = {
  stage: OnboardingStageId;
  entity: EntityType | null;
  friction: OnboardingFriction;
  selectedProductId: string | null;
  stageTitle: string;
  /** Financed product line for header (payable / discounting / participation). */
  programLabel: string;
  entityName: string;
  progressPercent: number;
  riskLevel: HeaderRiskLevel;
  onA2UIAction: (action: A2UIUserAction) => void;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function useOnboardingWorkspace() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    throw new Error(
      "useOnboardingWorkspace must be used within OnboardingWorkspaceProvider",
    );
  }
  return ctx;
}

function OnboardingFlowInner({ children }: { children: React.ReactNode }) {
  const { dispatch, playTimed, playbackActive } = useAgentStream();
  const dispatchStable = dispatch;
  const [stage, setStage] = useState<OnboardingStageId>(1);
  const [entity, setEntity] = useState<EntityType | null>(null);
  const [friction, setFriction] = useState<OnboardingFriction>({
    ...defaultOnboardingFriction,
  });
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null,
  );

  const lifecycleStartedRef = useRef(false);

  useEffect(() => {
    dispatchStable({
      kind: "a2ui_document",
      mode: "replace",
      blocks: buildOnboardingA2UI({
        stage,
        entity,
        friction,
        selectedProductId,
      }),
    });
    /** Tool strip baseline is applied after lifecycle playback (see handlers), not here,
     * so mock AG-UI tool_call_* events are not overwritten mid-stream. */
  }, [dispatchStable, stage, entity, friction, selectedProductId]);

  useEffect(() => {
    if (lifecycleStartedRef.current) return;
    lifecycleStartedRef.current = true;
    const correlationId = `onboard_${Date.now()}`;
    void (async () => {
      await playTimed(
        expandOnboardingLifecycleEvent({
          kind: "onboarding_started",
          correlationId,
        }),
      );
      const { tools, toolOrder } = toolsForOnboardingStage(1);
      dispatchStable({ kind: "activity_snapshot", tools, toolOrder });
    })();
  }, [playTimed, dispatchStable]);

  const onA2UIAction = useCallback(
    async (action: A2UIUserAction) => {
      if (playbackActive) return;

      switch (action.type) {
        case "select_entity": {
          const correlationId = `evt_${Date.now()}`;
          setEntity(action.entity);
          setStage(2);
          await playTimed(
            concatTimed([
              expandOnboardingLifecycleEvent({
                kind: "entity_type_selected",
                entity: action.entity,
                correlationId,
              }),
              expandOnboardingLifecycleEvent({
                kind: "form_requested",
                entity: action.entity,
                correlationId,
              }),
            ]),
          );
          {
            const { tools, toolOrder } = toolsForOnboardingStage(2);
            dispatchStable({ kind: "activity_snapshot", tools, toolOrder });
          }
          return;
        }
        case "product_select": {
          setSelectedProductId(action.productId);
          return;
        }
        case "confirm_stage": {
          if (stage >= 8) return;
          const lines = STAGE_CONFIRM[stage];
          if (!lines) return;

          const correlationId = `evt_${Date.now()}`;
          const frictionSnap = friction;

          if (stage === 3) {
            setFriction((f) => ({ ...f, missingDocument: false }));
          }
          if (stage === 4) {
            setFriction((f) => ({ ...f, incompleteRelationship: false }));
          }
          if (stage === 5) {
            setFriction((f) => ({ ...f, riskFlag: false }));
          }

          const nextStage = Math.min(8, stage + 1) as OnboardingStageId;
          setStage(nextStage);

          await playTimed(lines(correlationId, entity, frictionSnap));

          {
            const { tools, toolOrder } = toolsForOnboardingStage(nextStage);
            dispatchStable({ kind: "activity_snapshot", tools, toolOrder });
          }
          return;
        }
        case "approval_decision": {
          const correlationId = `appr_${Date.now()}`;
          const decision =
            action.decision === "approve"
              ? "approved"
              : action.decision === "reject"
                ? "rejected"
                : "changes_requested";

          await playTimed(
            expandOnboardingLifecycleEvent({
              kind: "approval_completed",
              decision,
              correlationId,
            }),
          );

          if (action.decision === "approve" && entity) {
            await playTimed(
              expandOnboardingLifecycleEvent({
                kind: "onboarding_completed",
                entityLabel: entityDisplayName[entity],
                correlationId,
              }),
            );
            setStage(8);
            {
              const { tools, toolOrder } = toolsForOnboardingStage(8);
              dispatchStable({ kind: "activity_snapshot", tools, toolOrder });
            }
          }
          return;
        }
        default: {
          /* Supplier-only actions are handled in `supplier-workspace-provider`. */
          return;
        }
      }
    },
    [playbackActive, playTimed, stage, entity, friction, dispatchStable],
  );

  const entityName = entity ? entityDisplayName[entity] : "—";
  const programLabel = resolveScfProgramLabel(entity, selectedProductId);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      stage,
      entity,
      friction,
      selectedProductId,
      stageTitle: onboardingStageTitle[stage],
      programLabel,
      entityName,
      progressPercent: onboardingProgressPercent(stage),
      riskLevel: onboardingRiskLevel(stage, friction),
      onA2UIAction,
    }),
    [
      stage,
      entity,
      friction,
      selectedProductId,
      programLabel,
      entityName,
      onA2UIAction,
    ],
  );

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function OnboardingWorkspaceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AgentStreamProvider createInitialWorkspace={createOnboardingAgentWorkspace}>
      <OnboardingFlowInner>{children}</OnboardingFlowInner>
    </AgentStreamProvider>
  );
}
