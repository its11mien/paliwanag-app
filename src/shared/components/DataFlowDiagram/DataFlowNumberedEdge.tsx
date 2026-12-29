"use client";

import { memo } from "react";
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath } from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";
import { cn } from "@/shared/utils/cn.utils";
import { DATA_FLOW_EDGE_ICONS } from "./dataFlowDiagram.constants";

export interface NumberedEdgeData extends Record<string, unknown> {
  readonly stepNumber: number;
  readonly fullLabel?: string;
  readonly isActive?: boolean;
  readonly failureKind?: "retry" | "error";
  readonly errorTag?: string;
  readonly pillOffsetX?: number;
  readonly pillOffsetY?: number;
}

function DataFlowNumberedEdgeInner({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  data,
}: EdgeProps) {
  const edgeData = (data ?? {}) as NumberedEdgeData;
  const stepNumber = edgeData.stepNumber ?? 1;
  const isActive = Boolean(edgeData.isActive);
  const failureKind = edgeData.failureKind;
  const dx = edgeData.pillOffsetX ?? 0;
  const dy = edgeData.pillOffsetY ?? 0;

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 10,
  });

  const RetryIcon = DATA_FLOW_EDGE_ICONS.RETRY;
  const ErrorIcon = DATA_FLOW_EDGE_ICONS.ERROR;

  const pillClasses =
    failureKind === "error"
      ? "border-sem-red-border bg-sem-red-bg text-sem-red-text"
      : failureKind === "retry"
        ? "border-sem-amber-border bg-sem-amber-bg text-sem-amber-text"
        : isActive
          ? "border-text-1 bg-text-1 text-surface-page"
          : "border-line bg-surface-2 text-text-1";

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} markerEnd={markerEnd} />
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX + dx}px, ${labelY + dy}px)`,
            pointerEvents: "none",
          }}
          title={edgeData.fullLabel}
          aria-label={
            edgeData.fullLabel
              ? `Step ${stepNumber}: ${edgeData.fullLabel}`
              : `Step ${stepNumber}`
          }
          className={cn(
            "inline-flex h-[22px] min-w-[22px] items-center justify-center gap-1 rounded-full border px-1.5 font-mono text-xs font-semibold leading-none",
            pillClasses,
          )}
        >
          {failureKind === "retry" && (
            <RetryIcon aria-hidden="true" className="h-3 w-3 shrink-0" />
          )}
          {failureKind === "error" && (
            <ErrorIcon aria-hidden="true" className="h-3 w-3 shrink-0" />
          )}
          <span>{edgeData.errorTag ?? stepNumber}</span>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

export const DataFlowNumberedEdge = memo(DataFlowNumberedEdgeInner);
