"use client";

import { memo } from "react";
import type { KeyboardEvent } from "react";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import type { DataFlowNodeKind } from "@/lib/types/notes.types";
import { cn } from "@/shared/utils/cn.utils";
import { DATA_FLOW_NODE_ICONS, SWIMLANE_VISUALS } from "./dataFlowDiagram.constants";
import { DATA_FLOW_DIAGRAM_STYLES } from "./dataFlowDiagram.styles";
import type { DataFlowFlowNode } from "./dataFlowDiagram.utils";
import { getNodeLane } from "./dataFlowLayout.utils";
import { useDataFlowStoreState } from "./dataFlowStore";

export interface DataFlowNodeIconProps {
  kind?: DataFlowNodeKind;
  className?: string;
}

export function DataFlowNodeIcon({
  kind = "service",
  className = "h-4 w-4",
}: DataFlowNodeIconProps) {
  const Icon = DATA_FLOW_NODE_ICONS[kind];
  return <Icon aria-hidden="true" className={className} />;
}

function DataFlowNodeCardInner({ data }: NodeProps<DataFlowFlowNode>) {
  const { item, stepNumber, store, onSelect, onHover } = data;
  const storeState = useDataFlowStoreState(store);

  const isSelected = storeState.selectedNodeId === item.id;
  const isHovered = storeState.hoveredNodeId === item.id;
  const isActiveStep =
    storeState.isStepping && storeState.activeStepNodeId === item.id;
  const isDimmed =
    storeState.isStepping &&
    storeState.activeStepNodeId !== null &&
    storeState.activeStepNodeId !== item.id &&
    !isHovered;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(item.id);
    }
  };

  const laneVisual = SWIMLANE_VISUALS[getNodeLane(item.kind, item)];

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={`${item.title}${item.subtitle ? ` — ${item.subtitle}` : ""}`}
      data-selected={isSelected ? "true" : "false"}
      data-hovered={isHovered ? "true" : "false"}
      data-active-step={isActiveStep ? "true" : "false"}
      onClick={() => onSelect(item.id)}
      onMouseEnter={() => onHover(item.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(item.id)}
      onBlur={() => onHover(null)}
      onKeyDown={handleKeyDown}
      className={cn(
        DATA_FLOW_DIAGRAM_STYLES.NODE_BASE,
        item.kind === "retry" && "border-dashed",
        item.kind === "client" && "rounded-full",
        isSelected || isActiveStep
          ? DATA_FLOW_DIAGRAM_STYLES.NODE_SELECTED
          : isHovered
            ? DATA_FLOW_DIAGRAM_STYLES.NODE_HIGHLIGHTED
            : DATA_FLOW_DIAGRAM_STYLES.NODE_DEFAULT,
        isDimmed && "opacity-40",
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className={DATA_FLOW_DIAGRAM_STYLES.HANDLE}
      />

      <span
        className={cn(
          DATA_FLOW_DIAGRAM_STYLES.NODE_ICON_WRAP,
          laneVisual.iconChipClass,
        )}
      >
        <DataFlowNodeIcon kind={item.kind} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {stepNumber !== undefined && (
            <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded border border-line bg-surface-1 px-1 font-mono text-xs font-semibold text-text-2">
              {stepNumber}
            </span>
          )}
          <p className={DATA_FLOW_DIAGRAM_STYLES.NODE_TITLE}>{item.title}</p>
        </div>
        {item.subtitle && (
          <p className={DATA_FLOW_DIAGRAM_STYLES.NODE_SUBTITLE}>
            {item.subtitle}
          </p>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className={DATA_FLOW_DIAGRAM_STYLES.HANDLE}
      />
    </div>
  );
}

export const DataFlowNodeCard = memo(DataFlowNodeCardInner);
