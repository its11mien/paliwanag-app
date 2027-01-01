"use client";

import { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { cn } from "@/shared/utils/cn.utils";
import {
  EXPLORER_COPY,
  EXPLORER_ICONS,
  EXPLORER_NODE_ICONS,
} from "./explorer.constants";
import { useExplorerStoreState } from "./explorerStore";
import type { ExplorerInteractionStore } from "./explorerStore";
import type { ExplorerNode, ExplorerNodeState } from "./explorer.types";
import { MiddleTruncate } from "./MiddleTruncate";

export interface ExplorerNodeCardData extends Record<string, unknown> {
  readonly node: ExplorerNode;
  readonly store: ExplorerInteractionStore;
  readonly neighborIds: ReadonlySet<string>;
  readonly onSelect: (nodeId: string, shiftKey: boolean) => void;
  readonly onHover: (nodeId: string | null) => void;
}

const HANDLE_CLASS =
  "!h-1.5 !w-1.5 !border-0 !bg-text-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-events-none";

const resolveNodeState = (node: ExplorerNode): ExplorerNodeState => {
  if (node.nodeState) return node.nodeState;
  if (node.isUnscanned) return "not_scanned";
  return "found_in_code";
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

  const state = resolveNodeState(node);
  const KindIcon = node.iconKey ? EXPLORER_NODE_ICONS[node.iconKey] : null;
  const CheckIcon = EXPLORER_ICONS.CHECK;
  const AlertIcon = EXPLORER_ICONS.ALERT;
  const ExternalIcon = EXPLORER_ICONS.EXTERNAL_LINK;

  // Four distinct states: border style + background + icon + word (never opacity fading for not_scanned)
  const containerStateClass =
    state === "not_scanned"
      ? "border border-dotted border-line bg-transparent"
      : state === "external"
        ? "border border-dashed border-line bg-transparent"
        : state === "inferred"
          ? "border border-line border-l-[3px] border-l-sem-amber-rule bg-surface-2"
          : "border border-line bg-surface-2";

  const titleColorClass =
    state === "not_scanned" ? "text-text-2" : "text-text-1";

  const fullTitle = node.titlePrefix
    ? `${node.titlePrefix} ${node.title}`
    : node.title;

  return (
    <div
      style={{ width: node.width, height: node.height }}
      title={
        state === "not_scanned"
          ? `${fullTitle} — ${EXPLORER_COPY.NOT_SCANNED_TOOLTIP}`
          : fullTitle
      }
      className={cn(
        "group relative flex flex-col justify-center gap-0.5 rounded-lg px-3 py-2 text-left transition-opacity duration-200 select-none",
        containerStateClass,
        isSelected && "outline outline-2 outline-offset-2 outline-text-1",
        !isSelected &&
          (isHovered || isActiveStep) &&
          "outline outline-1 outline-offset-0 outline-text-2",
        isWrongPick && "outline outline-2 outline-sem-amber-rule",
        isDimmed && "opacity-35",
        node.isUnscanned ? "cursor-default" : "cursor-pointer",
      )}
      role="button"
      tabIndex={0}
      aria-label={
        isHiddenByRecall ? `Hidden node ${node.stepNumber ?? ""}` : node.title
      }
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
      <Handle id="top" type="target" position={Position.Top} className={HANDLE_CLASS} />
      <Handle id="left" type="target" position={Position.Left} className={HANDLE_CLASS} />
      <Handle id="right" type="source" position={Position.Right} className={HANDLE_CLASS} />
      <Handle id="bottom" type="source" position={Position.Bottom} className={HANDLE_CLASS} />
      <Handle id="top-src" type="source" position={Position.Top} className={HANDLE_CLASS} />
      <Handle id="bottom-tgt" type="target" position={Position.Bottom} className={HANDLE_CLASS} />
      <Handle id="right-tgt" type="target" position={Position.Right} className={HANDLE_CLASS} />
      <Handle id="left-src" type="source" position={Position.Left} className={HANDLE_CLASS} />

      {/* Row 1 (20px): kind icon + single-line middle-truncated title + 6px visited dot top-right */}
      <div className="flex h-5 items-center justify-between gap-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
          {KindIcon && (
            <KindIcon
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-text-2"
            />
          )}
          {!isHiddenByRecall && node.titlePrefix && (
            <span className="shrink-0 whitespace-nowrap font-mono text-[13px] font-normal text-text-2">
              {node.titlePrefix}
            </span>
          )}
          <MiddleTruncate
            text={isHiddenByRecall ? "Click to reveal" : node.title}
            maxChars={node.titlePrefix ? 16 : 22}
            className={cn(
              "text-[14px] font-semibold leading-5",
              titleColorClass,
              node.filePath && !node.stepNumber && "font-mono",
            )}
          />
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {node.rankBadge !== undefined && (
            <span className="rounded border border-sem-blue-border bg-sem-blue-bg px-1 font-mono text-[11px] font-semibold text-sem-blue-text">
              #{node.rankBadge}
            </span>
          )}
          {node.isCycle && (
            <span className="rounded border border-sem-amber-border bg-sem-amber-bg px-1 font-mono text-[11px] font-semibold text-sem-amber-text">
              cycle
            </span>
          )}
          {isVisited && !isHiddenByRecall && (
            <span
              title="Explored"
              aria-label="Explored"
              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-text-2"
            />
          )}
        </div>
      </div>

      {/* Row 2 (16px): path tail, 12px mono text-3, single line */}
      <div className="h-4 overflow-hidden whitespace-nowrap font-mono text-[12px] leading-4 text-text-3">
        {isHiddenByRecall
          ? isWrongPick
            ? "Not yet"
            : "Recall mode"
          : (node.subtitle ?? "\u00A0")}
      </div>

      {/* Row 3 (16px): state marker (icon + word) + neutral role tag + fan-in right */}
      <div className="flex h-4 items-center justify-between gap-2 text-[12px] leading-4">
        <span
          className={cn(
            "inline-flex min-w-0 items-center gap-1 whitespace-nowrap font-medium",
            state === "found_in_code" && "text-sem-emerald-text",
            state === "inferred" && "text-sem-amber-text",
            state === "external" && "text-text-2",
            state === "not_scanned" && "text-text-3",
          )}
        >
          {state === "found_in_code" && (
            <>
              <CheckIcon
                aria-hidden="true"
                className="h-3 w-3 shrink-0 text-sem-emerald-rule"
              />
              <span>{EXPLORER_COPY.FOUND_IN_CODE}</span>
            </>
          )}
          {state === "inferred" && (
            <>
              <AlertIcon
                aria-hidden="true"
                className="h-3 w-3 shrink-0 text-sem-amber-rule"
              />
              <span>{EXPLORER_COPY.INFERRED}</span>
            </>
          )}
          {state === "external" && (
            <>
              <ExternalIcon aria-hidden="true" className="h-3 w-3 shrink-0" />
              <span>{EXPLORER_COPY.EXTERNAL}</span>
            </>
          )}
          {state === "not_scanned" && (
            <>
              <span aria-hidden="true" className="font-mono leading-none">
                ○
              </span>
              <span>{EXPLORER_COPY.NOT_SCANNED}</span>
            </>
          )}
        </span>

        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-text-2">
          {node.roleTag && !isHiddenByRecall && (
            <span className="font-medium text-text-2">{node.roleTag}</span>
          )}
          {!isHiddenByRecall &&
            node.fanInCount !== undefined &&
            node.fanInCount > 0 && (
              <span
                title={`imported by ${node.fanInCount} ${node.fanInCount === 1 ? "file" : "files"}`}
                className="font-mono text-text-2"
              >
                ← {node.fanInCount}
              </span>
            )}
        </div>
      </div>
    </div>
  );
}

export const ExplorerNodeCard = memo(ExplorerNodeCardInner);
