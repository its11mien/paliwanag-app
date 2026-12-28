"use client";

import type { KeyboardEvent } from "react";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import type { IconType } from "react-icons";
import {
  FiBox,
  FiCpu,
  FiDatabase,
  FiGlobe,
  FiLayers,
  FiRefreshCw,
  FiServer,
} from "react-icons/fi";
import type { DataFlowNodeKind } from "@/lib/types/notes.types";
import { cn } from "@/shared/utils/cn.utils";
import { DATA_FLOW_DIAGRAM_STYLES } from "./dataFlowDiagram.styles";
import type { DataFlowFlowNode } from "./dataFlowDiagram.utils";

const NODE_KIND_ICONS: Record<DataFlowNodeKind, IconType> = {
  client: FiGlobe,
  api: FiServer,
  database: FiDatabase,
  worker: FiCpu,
  queue: FiLayers,
  retry: FiRefreshCw,
  service: FiBox,
};

export interface DataFlowNodeIconProps {
  kind?: DataFlowNodeKind;
  className?: string;
}

export function DataFlowNodeIcon({
  kind = "service",
  className = "h-4 w-4",
}: DataFlowNodeIconProps) {
  const Icon = NODE_KIND_ICONS[kind];
  return <Icon aria-hidden="true" className={className} />;
}

export function DataFlowNodeCard({ data }: NodeProps<DataFlowFlowNode>) {
  const { item, isSelected, isHovered, onSelect, onHover } = data;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(item.id);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={`${item.title}${item.subtitle ? ` — ${item.subtitle}` : ""}`}
      onClick={() => onSelect(item.id)}
      onMouseEnter={() => onHover(item.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(item.id)}
      onBlur={() => onHover(null)}
      onKeyDown={handleKeyDown}
      className={cn(
        DATA_FLOW_DIAGRAM_STYLES.NODE_BASE,
        isSelected
          ? DATA_FLOW_DIAGRAM_STYLES.NODE_SELECTED
          : isHovered
            ? DATA_FLOW_DIAGRAM_STYLES.NODE_HIGHLIGHTED
            : DATA_FLOW_DIAGRAM_STYLES.NODE_DEFAULT,
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className={DATA_FLOW_DIAGRAM_STYLES.HANDLE}
      />

      <span className={DATA_FLOW_DIAGRAM_STYLES.NODE_ICON_WRAP}>
        <DataFlowNodeIcon kind={item.kind} />
      </span>

      <div className="min-w-0 flex-1">
        <p className={DATA_FLOW_DIAGRAM_STYLES.NODE_TITLE}>{item.title}</p>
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
