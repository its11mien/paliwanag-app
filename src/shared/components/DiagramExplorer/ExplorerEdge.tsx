"use client";

import { memo } from "react";
import { BaseEdge, EdgeLabelRenderer } from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";
import { cn } from "@/shared/utils/cn.utils";
import { EXPLORER_ICONS } from "./explorer.constants";
import { EXPLORER_EDGE_COLORS } from "./explorer.styles";
import { buildRoundedOrthogonalPath } from "./explorerLayout.utils";
import { useExplorerStoreState } from "./explorerStore";
import type { ExplorerInteractionStore } from "./explorerStore";
import type { ExplorerEdge as ExplorerEdgeModel } from "./explorer.types";

export interface ExplorerCustomEdgeData extends Record<string, unknown> {
  readonly edge: ExplorerEdgeModel;
  readonly store: ExplorerInteractionStore;
}

function ExplorerEdgeInner({ id, markerEnd, data }: EdgeProps) {
  const { edge, store } = data as ExplorerCustomEdgeData;
  const snap = useExplorerStoreState(store);

  const isHoveredEdge = snap.hoveredEdgeId === edge.id;
  const isActiveStepEdge =
    snap.isStepping &&
    Boolean(snap.activeStepNodeId) &&
    edge.target === snap.activeStepNodeId;
  const isHighlighted =
    isHoveredEdge ||
    snap.tracedEdgeIds.has(edge.id) ||
    isActiveStepEdge;
  const hasTrace = snap.tracedEdgeIds.size > 0 || snap.tracedNodeIds.size > 0;
  const isDimmed = hasTrace && !isHighlighted;
  const isMainFlowEdge = edge.kind === "flow";
  const shouldAnimateFlow = !isDimmed && (isMainFlowEdge || isHighlighted);

  const isDotted =
    edge.kind === "inferred" || Boolean(edge.isInferred);
  const isDashed =
    !isDotted &&
    (edge.kind === "retry" ||
      edge.kind === "error" ||
      edge.kind === "branch" ||
      edge.kind === "type_import" ||
      edge.kind === "shares_table" ||
      edge.kind === "framework" ||
      edge.kind === "navigates" ||
      Boolean(edge.isCycle));

  const stroke =
    edge.kind === "error"
      ? EXPLORER_EDGE_COLORS.ERROR
      : edge.kind === "retry" || edge.isCycle
        ? EXPLORER_EDGE_COLORS.RETRY
        : edge.kind === "shares_table"
          ? EXPLORER_EDGE_COLORS.TABLE
          : edge.kind === "inferred" || edge.kind === "branch" || edge.kind === "framework"
            ? EXPLORER_EDGE_COLORS.MUTED
            : isHighlighted
              ? EXPLORER_EDGE_COLORS.ACTIVE
              : EXPLORER_EDGE_COLORS.DEFAULT;

  const isQuietEdge =
    edge.kind === "branch" || edge.kind === "inferred" || edge.kind === "framework";
  const showVerbChip =
    Boolean(edge.label) && (Boolean(edge.alwaysShowVerb) || isHighlighted);

  const path = buildRoundedOrthogonalPath(edge.waypoints, 8);
  const shouldShowTravelingDot =
    !isDimmed && Boolean(path) && (isActiveStepEdge || isHoveredEdge);
  const AlertIcon = EXPLORER_ICONS.ALERT;
  const ErrorIcon = EXPLORER_ICONS.ERROR;

  const pillClasses =
    edge.kind === "error"
      ? "border-sem-red-border bg-sem-red-bg text-sem-red-text"
      : edge.kind === "retry" || edge.isCycle
        ? "border-sem-amber-border bg-sem-amber-bg text-sem-amber-text"
        : isHighlighted
          ? "border-text-1 bg-text-1 text-surface-page"
          : "border-line bg-surface-2 text-text-1";

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        interactionWidth={22}
        style={{
          stroke,
          strokeWidth: isHighlighted ? 2 : isQuietEdge ? 1.25 : 1.5,
          strokeDasharray: isDotted
            ? "2 4"
            : isDashed
              ? "6 4"
              : undefined,
          opacity: isDimmed ? 0.3 : isQuietEdge && !isHighlighted ? 0.78 : 1,
          transition: "opacity 200ms ease",
        }}
      />

      {/* Animated dashed overlay on Request Flow main-path edges and hovered/active edges (source -> target) */}
      {shouldAnimateFlow && path && (
        <path
          d={path}
          fill="none"
          stroke={
            isHighlighted
              ? EXPLORER_EDGE_COLORS.FLOW_PULSE
              : EXPLORER_EDGE_COLORS.FLOW_PULSE
          }
          strokeWidth={isHighlighted ? 2 : 1.5}
          strokeDasharray="6 6"
          strokeLinecap="round"
          opacity={isHighlighted ? 0.9 : 0.65}
          className="explorer-edge-march pointer-events-none"
        />
      )}

      {/* Crisp 4px traveling dot on the active step edge or hovered edge */}
      {shouldShowTravelingDot && (
        <circle
          r={4}
          fill={EXPLORER_EDGE_COLORS.FLOW_PULSE}
          className="explorer-edge-pulse pointer-events-none"
        >
          <animateMotion
            dur="1.2s"
            repeatCount="indefinite"
            path={path}
          />
        </circle>
      )}

      {edge.pill && edge.pill.needsLeader && (
        <line
          x1={edge.pill.anchorX}
          y1={edge.pill.anchorY}
          x2={edge.pill.x}
          y2={edge.pill.y}
          stroke={stroke}
          strokeWidth={1}
          strokeDasharray="2 2"
          opacity={isDimmed ? 0.25 : 0.7}
        />
      )}

      {edge.pill && (edge.stepNumber !== undefined || edge.errorTag) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${edge.pill.x}px, ${edge.pill.y}px)`,
              pointerEvents: "none",
              opacity: isDimmed ? 0.35 : 1,
            }}
            aria-label={
              edge.label
                ? `Step ${edge.stepNumber ?? ""}: ${edge.label}`
                : `Step ${edge.stepNumber ?? ""}`
            }
            className={cn(
              "inline-flex h-6 min-w-6 items-center justify-center gap-1 rounded-full border px-1.5 font-mono text-xs font-semibold leading-none",
              pillClasses,
            )}
          >
            {edge.kind === "retry" && (
              <AlertIcon aria-hidden="true" className="h-3 w-3 shrink-0" />
            )}
            {edge.kind === "error" && (
              <ErrorIcon aria-hidden="true" className="h-3 w-3 shrink-0" />
            )}
            <span>{edge.errorTag ?? edge.stepNumber}</span>
          </div>
        </EdgeLabelRenderer>
      )}

      {showVerbChip && edge.waypoints.length >= 2 && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${
                edge.pill
                  ? edge.pill.x
                  : (edge.waypoints[0].x +
                      edge.waypoints[edge.waypoints.length - 1].x) /
                    2
              }px, ${
                edge.pill
                  ? edge.pill.y - 22
                  : (edge.waypoints[0].y +
                      edge.waypoints[edge.waypoints.length - 1].y) /
                    2
              }px)`,
              pointerEvents: "none",
              opacity: isDimmed ? 0.3 : 1,
            }}
            className="rounded border border-line bg-surface/95 px-1.5 py-0.5 font-mono text-[11px] font-medium text-text-2 whitespace-nowrap"
          >
            {edge.isInferred ? `Inferred: ${edge.label}` : edge.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const ExplorerEdge = memo(ExplorerEdgeInner);
