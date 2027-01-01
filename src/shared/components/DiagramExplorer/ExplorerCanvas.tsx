"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Background,
  BackgroundVariant,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
} from "@xyflow/react";
import type {
  Edge,
  EdgeTypes,
  Node,
  NodeTypes,
  ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { cn } from "@/shared/utils/cn.utils";
import { EXPLORER_COPY, EXPLORER_ICONS } from "./explorer.constants";
import { EXPLORER_EDGE_COLORS, EXPLORER_STYLES } from "./explorer.styles";
import { ExplorerEdge } from "./ExplorerEdge";
import { ExplorerLaneNode } from "./ExplorerLaneNode";
import { ExplorerNodeCard } from "./ExplorerNodeCard";
import { ExplorerNodePopover } from "./ExplorerNodePopover";
import { useExplorerStoreState } from "./explorerStore";
import type { ExplorerInteractionStore } from "./explorerStore";
import type {
  ExplorerAdapterId,
  ExplorerAdapterOutput,
  ExplorerCrossLink,
  ExplorerViewportState,
} from "./explorer.types";

// Module-scoped React Flow constants so graph NEVER re-creates references on render.
const NODE_TYPES: NodeTypes = {
  explorerLane: ExplorerLaneNode,
  explorerNode: ExplorerNodeCard,
};

const EDGE_TYPES: EdgeTypes = {
  explorerEdge: ExplorerEdge,
};

export interface ExplorerCanvasCommands {
  resetView: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

export interface ExplorerCanvasProps {
  adapter: ExplorerAdapterOutput;
  store: ExplorerInteractionStore;
  isFullView: boolean;
  isViewportLocked: boolean;
  isAnimationSettled: boolean;
  isHintVisible: boolean;
  pendingPanNodeId: string | null;
  commandsRef: React.MutableRefObject<ExplorerCanvasCommands | null>;
  getSavedTabViewport: (tab: ExplorerAdapterId) => ExplorerViewportState | null;
  saveTabViewport: (vp: ExplorerViewportState) => void;
  onClearPendingPan: () => void;
  onSelectNode: (nodeId: string | null, shiftKey?: boolean) => void;
  onHoverNode: (nodeId: string | null) => void;
  onHoverEdge: (edgeId: string | null) => void;
  onDismissHint: () => void;
  onToggleViewportLock: () => void;
  onOpenFullView?: () => void;
  onCrossLink?: (link: ExplorerCrossLink) => void;
  children?: React.ReactNode;
}

const HoveredEdgeTooltip = memo(function HoveredEdgeTooltip({
  adapter,
  store,
}: {
  adapter: ExplorerAdapterOutput;
  store: ExplorerInteractionStore;
}) {
  const { hoveredEdgeId } = useExplorerStoreState(store);
  const edge = useMemo(
    () => adapter.edges.find((e) => e.id === hoveredEdgeId) ?? null,
    [adapter.edges, hoveredEdgeId],
  );
  if (!edge) return null;

  const srcTitle =
    adapter.nodes.find((n) => n.id === edge.source)?.title ?? edge.source;
  const tgtTitle =
    adapter.nodes.find((n) => n.id === edge.target)?.title ?? edge.target;
  const relation =
    edge.label ??
    (edge.isCycle
      ? "circular import"
      : edge.kind === "type_import"
        ? "type-only import"
        : edge.kind === "dynamic_import"
          ? "dynamic import"
          : edge.kind === "shares_table"
            ? "shares SQL table"
            : "connected");

  return (
    <div role="tooltip" className={EXPLORER_STYLES.EDGE_TOOLTIP}>
      <span className="font-mono font-semibold text-text-1">
        {srcTitle} → {tgtTitle}
      </span>
      <span className="mx-1.5 text-text-3">·</span>
      <span className="text-text-2">{relation}</span>
    </div>
  );
});

function ExplorerCanvasInner({
  adapter,
  store,
  isFullView,
  isViewportLocked,
  isAnimationSettled,
  isHintVisible,
  pendingPanNodeId,
  commandsRef,
  getSavedTabViewport,
  saveTabViewport,
  onClearPendingPan,
  onSelectNode,
  onHoverNode,
  onHoverEdge,
  onDismissHint,
  onToggleViewportLock,
  onOpenFullView,
  onCrossLink,
  children,
}: ExplorerCanvasProps) {
  const { fitView, zoomIn, zoomOut, setCenter, setViewport, getViewport, getZoom } =
    useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const hasUserMovedRef = useRef(false);
  const lastFittedKeyRef = useRef<string | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const lastSelectedIdRef = useRef<string | null>(null);
  const [popoverViewport, setPopoverViewport] = useState<ExplorerViewportState>({
    x: 0,
    y: 0,
    zoom: 1,
  });
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 480,
  });
  const [unconnectedExpanded, setUnconnectedExpanded] = useState(false);

  const syncPopoverGeometry = useCallback(() => {
    setPopoverViewport(getViewport());
    if (canvasContainerRef.current) {
      setContainerSize({
        width: canvasContainerRef.current.clientWidth || 800,
        height: canvasContainerRef.current.clientHeight || 480,
      });
    }
  }, [getViewport]);

  const fitOptions = useMemo(
    () => ({
      padding: isFullView ? 0.12 : 0.08,
      minZoom: 0.2,
      maxZoom: 1.6,
      duration: 0,
    }),
    [isFullView],
  );

  const resetFitOptions = useMemo(
    () => ({
      padding: isFullView ? 0.12 : 0.08,
      minZoom: 0.2,
      maxZoom: 1.6,
      duration: 240,
    }),
    [isFullView],
  );

  // Register imperative viewport commands for toolbar & keyboard shortcuts
  useEffect(() => {
    commandsRef.current = {
      resetView: () => {
        hasUserMovedRef.current = false;
        void fitView(resetFitOptions);
      },
      zoomIn: () => {
        void zoomIn({ duration: 180 });
      },
      zoomOut: () => {
        void zoomOut({ duration: 180 });
      },
    };
    return () => {
      commandsRef.current = null;
    };
  }, [commandsRef, fitView, resetFitOptions, zoomIn, zoomOut]);

  const handleInit = useCallback(
    (instance: ReactFlowInstance) => {
      if (!isAnimationSettled) return;
      const saved = getSavedTabViewport(adapter.id);
      if (saved && !isFullView) {
        void instance.setViewport(saved, { duration: 0 });
        return;
      }
      window.requestAnimationFrame(() => {
        void instance.fitView(fitOptions);
      });
    },
    [isAnimationSettled, getSavedTabViewport, adapter.id, isFullView, fitOptions],
  );

  // Fit ONCE after nodes initialize AND after open/close animation settles (never during!)
  useEffect(() => {
    if (!nodesInitialized || !isAnimationSettled) {
      return undefined;
    }
    const fitKey = `${adapter.id}:${adapter.nodes.length}:${adapter.groups.length}:${isFullView ? "full" : "inline"}`;
    if (lastFittedKeyRef.current === fitKey) {
      return undefined;
    }
    lastFittedKeyRef.current = fitKey;

    const saved = getSavedTabViewport(adapter.id);
    const rafId = window.requestAnimationFrame(() => {
      if (saved && !isFullView) {
        void setViewport(saved, { duration: 0 });
      } else {
        void fitView(fitOptions);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [
    nodesInitialized,
    isAnimationSettled,
    adapter.id,
    adapter.nodes.length,
    adapter.groups.length,
    isFullView,
    getSavedTabViewport,
    setViewport,
    fitView,
    fitOptions,
  ]);

  // Debounced resize refit ONLY if user has not manually panned/zoomed
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (hasUserMovedRef.current || !isAnimationSettled) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void fitView(resetFitOptions);
      }, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (timer) clearTimeout(timer);
    };
  }, [fitView, resetFitOptions, isAnimationSettled]);

  // Pan smoothly to a target node when stepping, searching, or cross-linking
  useEffect(() => {
    if (!pendingPanNodeId || !isAnimationSettled) return;
    const target = adapter.nodes.find((n) => n.id === pendingPanNodeId);
    if (target) {
      const currentZoom = Math.min(1.4, Math.max(0.6, getZoom()));
      void setCenter(
        target.x + target.width / 2,
        target.y + target.height / 2,
        { zoom: currentZoom, duration: 360 },
      );
    }
    onClearPendingPan();
  }, [pendingPanNodeId, isAnimationSettled, adapter.nodes, getZoom, setCenter, onClearPendingPan]);

  // When the 400px right details drawer opens in full view on desktop, pan
  // horizontally ONLY enough so the selected node is not covered by the overlay.
  useEffect(() => {
    if (!isAnimationSettled || !isFullView) return undefined;
    const DRAWER_WIDTH = 400;
    const SAFE_GAP = 16;

    const handleSelectionPan = () => {
      const selectedId = store.getSnapshot().selectedNodeId;
      if (selectedId === lastSelectedIdRef.current) return;
      lastSelectedIdRef.current = selectedId;

      if (!selectedId || typeof window === "undefined" || window.innerWidth < 1100) {
        return;
      }
      const containerWidth = canvasContainerRef.current?.clientWidth ?? 0;
      if (containerWidth <= DRAWER_WIDTH + 80) return;

      const target = adapter.nodes.find((n) => n.id === selectedId);
      if (!target) return;

      const vp = getViewport();
      const screenRight = (target.x + target.width) * vp.zoom + vp.x;
      const maxVisibleX = containerWidth - DRAWER_WIDTH - SAFE_GAP;
      if (screenRight > maxVisibleX) {
        const deltaX = screenRight - maxVisibleX;
        void setViewport(
          { x: vp.x - deltaX, y: vp.y, zoom: vp.zoom },
          { duration: 220 },
        );
      }
    };

    return store.subscribe(handleSelectionPan);
  }, [isAnimationSettled, isFullView, store, adapter.nodes, getViewport, setViewport]);

  // Precompute direct neighbors map for Focus mode (H)
  const neighborsById = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const n of adapter.nodes) {
      map.set(n.id, new Set());
    }
    for (const e of adapter.edges) {
      map.get(e.source)?.add(e.target);
      map.get(e.target)?.add(e.source);
    }
    return map;
  }, [adapter.nodes, adapter.edges]);

  // Memoize nodes by DATA ONLY (canvas lanes + interactive nodes)
  const flowNodes = useMemo<Node[]>(() => {
    const laneNodes: Node[] = adapter.groups.map((group) => ({
      id: `lane::${group.id}`,
      type: "explorerLane",
      position: { x: group.x, y: group.y },
      draggable: false,
      selectable: false,
      focusable: false,
      zIndex: 0,
      style: {
        width: group.width,
        height: group.height,
        pointerEvents: "none",
      },
      data: { group },
    }));

    const itemNodes: Node[] = adapter.nodes.map((node) => ({
      id: node.id,
      type: "explorerNode",
      position: { x: node.x, y: node.y },
      draggable: false,
      selectable: true,
      zIndex: 10,
      data: {
        node,
        store,
        neighborIds: neighborsById.get(node.id) ?? new Set<string>(),
        onSelect: onSelectNode,
        onHover: onHoverNode,
      },
    }));

    return [...laneNodes, ...itemNodes];
  }, [adapter.groups, adapter.nodes, store, neighborsById, onSelectNode, onHoverNode]);

  // Memoize edges by DATA ONLY
  const flowEdges = useMemo<Edge[]>(
    () =>
      adapter.edges.map((edge) => {
        const stroke =
          edge.kind === "error"
            ? EXPLORER_EDGE_COLORS.ERROR
            : edge.kind === "retry" || edge.isCycle
              ? EXPLORER_EDGE_COLORS.RETRY
              : edge.kind === "shares_table"
                ? EXPLORER_EDGE_COLORS.TABLE
                : EXPLORER_EDGE_COLORS.DEFAULT;

        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          sourceHandle:
            edge.sourceHandle === "top"
              ? "top-src"
              : edge.sourceHandle === "left"
                ? "left-src"
                : edge.sourceHandle,
          targetHandle:
            edge.targetHandle === "bottom"
              ? "bottom-tgt"
              : edge.targetHandle === "right"
                ? "right-tgt"
                : edge.targetHandle,
          type: "explorerEdge",
          zIndex: 1,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
            width: 15,
            height: 15,
          },
          data: { edge, store },
        };
      }),
    [adapter.edges, store],
  );

  // Clean fallback list when < 3 edges or sparse graph
  if (adapter.fallbackList) {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface-page p-4">
        <div className="mb-3 space-y-1">
          <h4 className="font-serif text-base font-medium text-text-1">
            {adapter.fallbackList.heading}
          </h4>
          <p className="text-xs text-text-3">
            {adapter.fallbackList.explanation}
          </p>
        </div>
        <ol className="divide-y divide-line rounded-lg border border-line bg-surface">
          {adapter.fallbackList.items.map((item, idx) => (
            <li key={item.id} className="flex items-start gap-3 px-3.5 py-3">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-line bg-surface-2 font-mono text-xs font-semibold text-text-2">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate font-mono text-xs font-semibold text-text-1">
                    {item.title}
                  </span>
                  {item.badge && (
                    <span className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-text-2">
                      {item.badge}
                    </span>
                  )}
                </div>
                {item.subtitle && (
                  <p className="mt-0.5 truncate font-mono text-xs text-text-3">
                    {item.subtitle}
                  </p>
                )}
                <p className="mt-1 text-xs leading-relaxed text-text-2">
                  {item.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={canvasContainerRef}
      style={{ contain: "layout paint" }}
      aria-label={`${adapter.label} diagram canvas`}
      className={cn(
        "relative min-h-0 flex-1 bg-surface-page select-none",
        isFullView && "touch-none",
      )}
    >
      {isHintVisible && (
        <div className={EXPLORER_STYLES.HINT_BANNER}>
          {isFullView
            ? EXPLORER_COPY.FIRST_USE_HINT_FULL
            : EXPLORER_COPY.FIRST_USE_HINT_INLINE}
        </div>
      )}

      <HoveredEdgeTooltip adapter={adapter} store={store} />

      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView={isAnimationSettled}
        fitViewOptions={fitOptions}
        minZoom={0.2}
        maxZoom={1.6}
        onInit={handleInit}
        onMoveStart={(event) => {
          if (event) {
            hasUserMovedRef.current = true;
            onDismissHint();
          }
        }}
        onMoveEnd={() => {
          const vp = getViewport();
          if (!isFullView) {
            saveTabViewport(vp);
            syncPopoverGeometry();
          }
        }}
        onEdgeMouseEnter={(_, edge) => onHoverEdge(edge.id)}
        onEdgeMouseLeave={() => onHoverEdge(null)}
        onPaneClick={() => onSelectNode(null, false)}
        nodesDraggable={false}
        nodesConnectable={false}
        elevateEdgesOnSelect={false}
        elementsSelectable={true}
        panOnDrag={!isViewportLocked}
        zoomOnScroll={isFullView && !isViewportLocked}
        panOnScroll={false}
        zoomActivationKeyCode={isFullView ? null : "Control"}
        zoomOnPinch={!isViewportLocked}
        zoomOnDoubleClick={!isViewportLocked}
        preventScrolling={isFullView}
        className="bg-surface-page"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="var(--line)"
          className="opacity-60"
        />
        {adapter.nodes.length > 0 && (
          <MiniMap
            pannable
            zoomable
            position="bottom-right"
            style={{
              width: 160,
              height: 96,
              backgroundColor: "var(--surface)",
              border: "1px solid var(--line)",
              borderRadius: 8,
            }}
            maskColor="rgba(0,0,0,0.08)"
            nodeColor="var(--text-3)"
            className="hidden sm:block"
          />
        )}
      </ReactFlow>

      {/* Semantic zoom group overview when File Map zoom drops below 0.6 */}
      {adapter.id === "file_map" &&
        popoverViewport.zoom < 0.6 &&
        adapter.groupSummaries &&
        adapter.groupSummaries.length > 0 && (
          <div
            aria-label="Folder group overview"
            className="pointer-events-auto absolute inset-4 z-20 flex flex-wrap content-start gap-3 overflow-y-auto rounded-lg border border-line bg-surface-page/95 p-4"
          >
            {adapter.groupSummaries.map((summary) => (
              <button
                key={summary.id}
                type="button"
                onClick={() => {
                  void setCenter(
                    summary.x + summary.width / 2,
                    summary.y + summary.height / 2,
                    { zoom: 0.95, duration: 320 },
                  );
                  setPopoverViewport((prev) => ({ ...prev, zoom: 0.95 }));
                }}
                className="flex w-[240px] flex-col gap-1.5 rounded-lg border border-line bg-surface p-3 text-left hover:border-text-2 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-xs font-semibold text-text-1">
                    {summary.label}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-text-3">
                    {summary.fileCount} {summary.fileCount === 1 ? "file" : "files"}
                  </span>
                </div>
                <p className="line-clamp-1 text-xs text-text-2">
                  {summary.roleSummary}
                </p>
                {summary.topFiles.length > 0 && (
                  <p className="truncate font-mono text-[11px] text-text-3">
                    {summary.topFiles.join(" · ")}
                  </p>
                )}
              </button>
            ))}
          </div>
        )}

      {/* Collapsed Unconnected files pill at bottom of File Map (collapsed by default) */}
      {adapter.id === "file_map" &&
        adapter.unconnectedNodes &&
        adapter.unconnectedNodes.length > 0 && (
          <div className="pointer-events-auto absolute bottom-3 left-14 right-48 z-20 max-w-3xl">
            <div className="overflow-hidden rounded-lg border border-line bg-surface/95 shadow-sm">
              <button
                type="button"
                aria-expanded={unconnectedExpanded}
                onClick={() => setUnconnectedExpanded((prev) => !prev)}
                className="flex h-9 w-full items-center justify-between gap-2 px-3 text-left font-mono text-xs font-medium text-text-2 hover:bg-surface-2 hover:text-text-1 cursor-pointer"
              >
                <span>
                  {unconnectedExpanded ? "▾" : "▸"} Unconnected files (
                  {adapter.unconnectedNodes.length})
                </span>
                <span className="text-[11px] text-text-3">
                  {unconnectedExpanded ? "Hide" : "Show"}
                </span>
              </button>
              {unconnectedExpanded && (
                <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto border-t border-line p-2.5">
                  {adapter.unconnectedNodes.map((uNode) => (
                    <button
                      key={uNode.id}
                      type="button"
                      onClick={() => onSelectNode(uNode.id, false)}
                      className="flex h-10 w-[220px] items-center justify-between gap-2 rounded-md border border-line bg-surface-page px-2.5 text-left font-mono text-xs text-text-1 hover:border-text-2 cursor-pointer"
                    >
                      <span className="truncate font-medium">
                        {uNode.titlePrefix ? `${uNode.titlePrefix}` : ""}
                        {uNode.title}
                      </span>
                      {uNode.roleTag && (
                        <span className="shrink-0 text-[11px] text-text-3">
                          {uNode.roleTag}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      {/* Bottom-left vertical zoom/fit/lock control stack (36px buttons) */}
      <div className={EXPLORER_STYLES.CANVAS_CONTROLS_STACK}>
        <button
          type="button"
          onClick={() => void zoomIn({ duration: 180 })}
          aria-label={EXPLORER_COPY.ZOOM_IN}
          title={`${EXPLORER_COPY.ZOOM_IN} (+)`}
          className={EXPLORER_STYLES.CANVAS_CONTROL_BTN}
        >
          <EXPLORER_ICONS.PLUS aria-hidden="true" className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => void zoomOut({ duration: 180 })}
          aria-label={EXPLORER_COPY.ZOOM_OUT}
          title={`${EXPLORER_COPY.ZOOM_OUT} (-)`}
          className={EXPLORER_STYLES.CANVAS_CONTROL_BTN}
        >
          <EXPLORER_ICONS.MINUS aria-hidden="true" className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            hasUserMovedRef.current = false;
            void fitView(resetFitOptions);
          }}
          aria-label={EXPLORER_COPY.RESET_VIEW}
          title={`${EXPLORER_COPY.RESET_VIEW} (0)`}
          className={EXPLORER_STYLES.CANVAS_CONTROL_BTN}
        >
          <EXPLORER_ICONS.MAXIMIZE aria-hidden="true" className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onToggleViewportLock}
          aria-pressed={isViewportLocked}
          aria-label={
            isViewportLocked ? "Unlock pan and zoom" : "Lock pan and zoom"
          }
          title={isViewportLocked ? "Unlock pan and zoom" : "Lock pan and zoom"}
          className={EXPLORER_STYLES.CANVAS_CONTROL_BTN}
        >
          {isViewportLocked ? (
            <EXPLORER_ICONS.LOCK aria-hidden="true" className="h-4 w-4" />
          ) : (
            <EXPLORER_ICONS.UNLOCK aria-hidden="true" className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Full-view legend row beside zoom controls */}
      {isFullView && adapter.legend.length > 0 && (
        <div className="pointer-events-none absolute bottom-3 left-14 z-20 hidden h-6 items-center gap-3 rounded-md border border-line bg-surface/95 px-2.5 text-xs text-text-3 sm:flex">
          {adapter.legend.map((item) => (
            <span key={item.id} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={
                  item.style === "solid"
                    ? "inline-block h-0.5 w-3.5 bg-text-2"
                    : item.style === "dashed-amber"
                      ? "inline-block w-3.5 border-t-2 border-dashed border-sem-amber-rule"
                      : item.style === "dashed-red"
                        ? "inline-block w-3.5 border-t-2 border-dashed border-sem-red-rule"
                        : "inline-block w-3.5 border-t-2 border-dashed border-text-3"
                }
              />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      )}

      {/* Inline anchored popover (320px) — never covers the selected node */}
      {!isFullView && onOpenFullView && onCrossLink && (
        <ExplorerNodePopover
          nodes={adapter.nodes}
          nodeDetails={adapter.nodeDetails}
          store={store}
          viewport={popoverViewport}
          containerSize={containerSize}
          onClose={() => onSelectNode(null, false)}
          onOpenFullDetails={onOpenFullView}
          onCrossLink={onCrossLink}
        />
      )}

      {children}
    </div>
  );
}

export function ExplorerCanvas(props: ExplorerCanvasProps) {
  return (
    <ReactFlowProvider>
      <ExplorerCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
