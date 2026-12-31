"use client";

import { memo } from "react";
import type { NodeProps } from "@xyflow/react";
import { cn } from "@/shared/utils/cn.utils";
import {
  EXPLORER_NODE_ICONS,
  EXPLORER_TONE_VISUALS,
} from "./explorer.constants";
import type { ExplorerGroup } from "./explorer.types";

export interface ExplorerLaneNodeData extends Record<string, unknown> {
  readonly group: ExplorerGroup;
}

function ExplorerLaneNodeInner({ data }: NodeProps) {
  const { group } = data as ExplorerLaneNodeData;
  const visual = EXPLORER_TONE_VISUALS[group.tone];
  const Icon = EXPLORER_NODE_ICONS[group.iconKey];

  return (
    <div
      aria-label={`Lane: ${group.label}`}
      style={{
        width: group.width,
        height: group.height,
        pointerEvents: "none",
      }}
      className={cn(
        "rounded-lg border border-t-[3px] select-none",
        visual.borderClass,
        visual.topRuleClass,
        visual.tintClass,
      )}
    >
      <div
        className={cn(
          "inline-flex items-center gap-1.5 px-3 pt-2 font-mono text-xs font-semibold tracking-wide",
          visual.headerTextClass,
        )}
      >
        <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
        <span>{group.label}</span>
      </div>
    </div>
  );
}

export const ExplorerLaneNode = memo(ExplorerLaneNodeInner);
