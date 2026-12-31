"use client";

import { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { cn } from "@/shared/utils/cn.utils";
import {
  EXPLORER_ICONS,
  EXPLORER_NODE_ICONS,
} from "./explorer.constants";
import { useExplorerStoreState } from "./explorerStore";
import type { ExplorerInteractionStore } from "./explorerStore";
import type { ExplorerNode } from "./explorer.types";

export interface ExplorerNodeCardData extends Record<string, unknown> {
  readonly node: ExplorerNode;
  readonly store: ExplorerInteractionStore;
  readonly neighborIds: ReadonlySet<string>;
  readonly onSelect: (nodeId: string, shiftKey: boolean) => void;
  readonly onHover: (nodeId: string | null) => void;
}

const HIDDEN_HANDLE_STYLE = {
  opacity: 0,
  width: 6,
  height: 6,
  pointerEvents: "none" as const,
};

function ExplorerNodeCardInner({ data }: NodeProps) {
  const { node, store, neighborIds, onSelect, onHover } =
    data as ExplorerNodeCardData;
  const snap = useExplorerStoreState(store);

  const isSelected = snap.selectedNodeId === node.id;
  const isHovered = snap.hoveredNodeId === node.id;
  const isActiveStep = snap.isStepping && snap.activeStepNodeId === node.id;
  const isVisited = snap.visitedNodeIds.has(node.id);
  const isWrongPick = snap.wrongPickNodeId === node.id;

  // Dimming rules:
  // 1. Hover trace or Shift+Click path trace -> dim nodes outside trace to 35%
  // 2. Focus mode (H) with a selected node -> dim nodes outside selected + direct neighbors to 35%
  const hasTrace = snap.tracedNodeIds.size > 0;
  const isDimmedByTrace = hasTrace && !snap.tracedNodeIds.has(node.id);
  const isDimmedByFocus =
    snap.focusMode &&
    Boolean(snap.selectedNodeId) &&
    snap.selectedNodeId !== node.id &&
    !neighborIds.has(node.id);
  const isDimmed = isDimmedByTrace || isDimmedByFocus;

  const isHiddenByRecall =
    snap.recallMode && !snap.revealedNodeIds.has(node.id);

  const KindIcon = node.iconKey ? EXPLORER_NODE_ICONS[node.iconKey] : null;
  const CheckIcon = EXPLORER_ICONS.CHECK;

  return (
    <div
      style={{ width: node.width, height: node.height }}
      className={cn(
        "relative flex flex-col justify-center rounded-lg border bg-surface px-3 py-2.5 text-left transition-opacity duration-200 select-none",
        node.isUnscanned ? "border-dashed border-line" : "border-line",
        isSelected && "outline outline-2 outline-offset-0 outline-text-1",
        !isSelected &&
          (isHovered || isActiveStep) &&
          "outline outline-1 outline-offset-0 outline-text-2",
        isWrongPick && "outline outline-2 outline-sem-amber-rule",
        isDimmed && "opacity-35",
        node.isUnscanned ? "cursor-default" : "cursor-pointer",
      )}
      role="button"
      tabIndex={0}
      aria-label={isHiddenByRecall ? `Hidden node ${node.stepNumber ?? ""}` : node.title}
      aria-pressed={isSelected}
      onMouseEnter={() => onHover(node.id)}
      onMouseLeave={() => onHover(null)}
      onClick={(event) => {
        event.stopPropagation();
        if (!node.isUnscanned) {
          onSelect(node.id, event.shiftKey);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (!node.isUnscanned) {
            onSelect(node.id, event.shiftKey);
          }
        }
      }}
    >
      <Handle id="top" type="target" position={Position.Top} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="left" type="target" position={Position.Left} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="right" type="source" position={Position.Right} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="bottom" type="source" position={Position.Bottom} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="top-src" type="source" position={Position.Top} style={HIDDEN_HANDLE_STYLE} />
      <Handle id="bottom-tgt" type="target" position={Position.Bottom} style={HIDDEN_HANDLE_STYLE} />

      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-1.5">
          {node.stepNumber !== undefined && (
            <span className="mt-0.5 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded bg-surface-2 px-1 font-mono text-xs font-semibold text-text-2">
              {node.stepNumber}
            </span>
          )}
          {KindIcon && !node.roleTag && (
            <KindIcon
              aria-hidden="true"
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-2"
            />
          )}
          <span
            className={cn(
              "line-clamp-2 break-words text-[13.5px] font-semibold leading-snug text-text-1",
              node.filePath && !node.stepNumber && "font-mono",
            )}
          >
            {isHiddenByRecall ? "Click to reveal" : node.title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {node.rankBadge !== undefined && (
            <span className="rounded border border-sem-blue-border bg-sem-blue-bg px-1 py-0.5 font-mono text-[11px] font-semibold text-sem-blue-text">
              #{node.rankBadge}
            </span>
          )}
          {node.roleTag && !isHiddenByRecall && (
            <span className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] font-medium text-text-2">
              {node.roleTag}
            </span>
          )}
          {node.isCycle && (
            <span className="rounded border border-sem-amber-border bg-sem-amber-bg px-1 py-0.5 font-mono text-[11px] font-semibold text-sem-amber-text">
              cycle
            </span>
          )}
          {isVisited && !isHiddenByRecall && (
            <span
              title="Explored"
              aria-label="Explored"
              className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sem-emerald-bg text-sem-emerald-rule"
            >
              <CheckIcon aria-hidden="true" className="h-2.5 w-2.5" />
            </span>
          )}
        </div>
      </div>

      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-text-3">
        <span className="truncate font-mono text-xs leading-tight">
          {isHiddenByRecall
            ? isWrongPick
              ? "Not yet"
              : "Recall mode"
            : (node.subtitle ?? "")}
        </span>
        {!isHiddenByRecall &&
          node.fanInCount !== undefined &&
          node.fanInCount > 0 && (
            <span className="shrink-0 font-mono text-xs text-text-2">
              imported by {node.fanInCount}
            </span>
          )}
      </div>
    </div>
  );
}

export const ExplorerNodeCard = memo(ExplorerNodeCardInner);
