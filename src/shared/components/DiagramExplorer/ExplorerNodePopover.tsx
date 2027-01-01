"use client";

import { memo, useMemo } from "react";
import { Button } from "@/shared/components/Button/Button";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";
import { SemanticMarker } from "@/shared/components/SemanticMarker/SemanticMarker";
import { EXPLORER_COPY, EXPLORER_ICONS } from "./explorer.constants";
import { EXPLORER_STYLES } from "./explorer.styles";
import { useExplorerStoreState } from "./explorerStore";
import type { ExplorerInteractionStore } from "./explorerStore";
import type {
  ExplorerCrossLink,
  ExplorerNode,
  ExplorerNodeDetail,
  ExplorerViewportState,
} from "./explorer.types";

export interface ExplorerNodePopoverProps {
  nodes: readonly ExplorerNode[];
  nodeDetails: Readonly<Record<string, ExplorerNodeDetail>>;
  store: ExplorerInteractionStore;
  viewport: ExplorerViewportState;
  containerSize: { readonly width: number; readonly height: number };
  onClose: () => void;
  onOpenFullDetails: () => void;
  onCrossLink: (link: ExplorerCrossLink) => void;
}

const POPOVER_W = 320;
const POPOVER_H = 220;
const SAFE_MARGIN = 12;

function ExplorerNodePopoverInner({
  nodes,
  nodeDetails,
  store,
  viewport,
  containerSize,
  onClose,
  onOpenFullDetails,
  onCrossLink,
}: ExplorerNodePopoverProps) {
  const snap = useExplorerStoreState(store);
  const selectedId = snap.selectedNodeId;

  const detail = selectedId ? nodeDetails[selectedId] : null;
  const node = useMemo(
    () => (selectedId ? nodes.find((n) => n.id === selectedId) ?? null : null),
    [nodes, selectedId],
  );

  const placement = useMemo(() => {
    const cw = Math.max(POPOVER_W + SAFE_MARGIN * 2, containerSize.width || 800);
    const ch = Math.max(POPOVER_H + SAFE_MARGIN * 2, containerSize.height || 480);

    if (!node) {
      return { left: SAFE_MARGIN, top: SAFE_MARGIN };
    }

    const nodeLeft = node.x * viewport.zoom + viewport.x;
    const nodeTop = node.y * viewport.zoom + viewport.y;
    const nodeRight = nodeLeft + node.width * viewport.zoom;
    const nodeBottom = nodeTop + node.height * viewport.zoom;

    // Prefer right of node; flip left if it would clip; fallback below/above node
    let left = nodeRight + 12;
    let top = nodeTop;

    if (left + POPOVER_W > cw - SAFE_MARGIN) {
      if (nodeLeft - POPOVER_W - 12 >= SAFE_MARGIN) {
        left = nodeLeft - POPOVER_W - 12;
      } else {
        left = Math.max(
          SAFE_MARGIN,
          Math.min(cw - POPOVER_W - SAFE_MARGIN, nodeLeft),
        );
        top =
          nodeBottom + 12 + POPOVER_H <= ch - SAFE_MARGIN
            ? nodeBottom + 12
            : Math.max(SAFE_MARGIN, nodeTop - POPOVER_H - 12);
      }
    }

    top = Math.max(SAFE_MARGIN, Math.min(ch - POPOVER_H - SAFE_MARGIN, top));
    left = Math.max(SAFE_MARGIN, Math.min(cw - POPOVER_W - SAFE_MARGIN, left));

    return { left: Math.round(left), top: Math.round(top) };
  }, [node, viewport, containerSize]);

  if (!detail) {
    return null;
  }

  const CloseIcon = EXPLORER_ICONS.CLOSE;
  const CheckIcon = EXPLORER_ICONS.CHECK;
  const AlertIcon = EXPLORER_ICONS.ALERT;
  const ExternalLinkIcon = EXPLORER_ICONS.EXTERNAL_LINK;
  const ArrowRightIcon = EXPLORER_ICONS.ARROW_RIGHT;

  const isFound = detail.tag !== "inferred";

  return (
    <aside
      data-lenis-prevent
      role="complementary"
      aria-label={`Details for ${detail.title}`}
      style={{ left: placement.left, top: placement.top }}
      className={EXPLORER_STYLES.POPOVER_CARD}
    >
      <div className="flex items-start justify-between gap-2 border-b border-line px-3.5 py-2.5">
        <div className="min-w-0 space-y-1">
          <h4 className="truncate text-[14px] font-semibold text-text-1">
            {detail.title}
          </h4>
          <div className="flex flex-wrap items-center gap-1.5">
            <SemanticMarker
              kind={isFound ? "found_in_code" : "inferred"}
              label={
                isFound ? EXPLORER_COPY.FOUND_IN_CODE : EXPLORER_COPY.INFERRED
              }
              Icon={isFound ? CheckIcon : AlertIcon}
            />
            {detail.fileRef && (
              <span className="truncate font-mono text-xs text-text-3">
                {detail.fileRef}
              </span>
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={EXPLORER_COPY.DETAILS_CLOSE}
          onClick={onClose}
        >
          <CloseIcon aria-hidden="true" className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-2.5 text-[13px]">
        <p className="line-clamp-3 leading-relaxed text-text-2">
          <InlineCodeText text={detail.summary || detail.explanation} />
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            variant="primary"
            size="xs"
            onClick={onOpenFullDetails}
          >
            {EXPLORER_COPY.OPEN_DETAILS}
          </Button>
          {detail.githubUrl && (
            <a
              href={detail.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-text-2 underline-offset-4 hover:text-text-1 hover:underline"
            >
              <span>{EXPLORER_COPY.DETAILS_OPEN_GITHUB}</span>
              <ExternalLinkIcon aria-hidden="true" className="h-3 w-3" />
            </a>
          )}
          {detail.crossLinks && detail.crossLinks.length > 0 && (
            <button
              type="button"
              onClick={() => onCrossLink(detail.crossLinks![0])}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline cursor-pointer"
            >
              <span>{detail.crossLinks[0].label}</span>
              <ArrowRightIcon aria-hidden="true" className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

export const ExplorerNodePopover = memo(ExplorerNodePopoverInner);
