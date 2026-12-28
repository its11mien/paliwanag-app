"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import type { NodeTypes } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  FiChevronLeft,
  FiChevronRight,
  FiCopy,
  FiMaximize2,
  FiPause,
  FiPlay,
  FiRotateCw,
  FiX,
} from "react-icons/fi";
import type {
  DataFlowEdgeItem,
  DataFlowNodeItem,
  NoteItem,
} from "@/lib/types/notes.types";
import { Button } from "@/shared/components/Button/Button";
import { useSmoothScroll } from "@/shared/components/SmoothScrollProvider/SmoothScrollProvider";
import { cn } from "@/shared/utils/cn.utils";
import { DataFlowDetailPanel } from "./DataFlowDetailPanel";
import { DATA_FLOW_DIAGRAM_STYLES } from "./dataFlowDiagram.styles";
import {
  buildFlowEdges,
  buildFlowNodes,
  getConnectedEdgeIds,
} from "./dataFlowDiagram.utils";
import { DataFlowFallbackFlow } from "./DataFlowFallbackFlow";
import {
  exportGraphAsMermaid,
  validateAndLayoutDataFlow,
} from "./dataFlowLayout.utils";
import { DataFlowNodeCard } from "./DataFlowNodeCard";

const NODE_TYPES: NodeTypes = {
  dataFlowNode: DataFlowNodeCard,
};

const FIT_VIEW_OPTIONS = {
  padding: 0.22,
  duration: 200,
} as const;

export interface DataFlowDiagramLabels {
  readonly hintText?: string;
  readonly resetViewLabel?: string;
  readonly takeawayHeading?: string;
  readonly codeSnippetHeading?: string;
  readonly closeDetailLabel?: string;
  readonly foundInCodeLabel?: string;
  readonly inferredLabel?: string;
}

export interface DataFlowDiagramProps {
  nodes?: readonly DataFlowNodeItem[];
  edges?: readonly DataFlowEdgeItem[];
  fallbackItems?: readonly NoteItem[];
  labels?: DataFlowDiagramLabels;
}

const DEFAULT_LABELS: Required<DataFlowDiagramLabels> = {
  hintText: "Drag to pan · Click a node or step through below",
  resetViewLabel: "Reset view",
  takeawayHeading: "Why this matters",
  codeSnippetHeading: "Code snippet",
  closeDetailLabel: "Close node details",
  foundInCodeLabel: "Found in code",
  inferredLabel: "Inferred - check this",
};

interface InteractiveDiagramCanvasProps {
  nodes: readonly DataFlowNodeItem[];
  edges: readonly DataFlowEdgeItem[];
  lanes: readonly string[];
  labels: Required<DataFlowDiagramLabels>;
  isFullView?: boolean;
  activeStepIndex: number;
  isPlaying: boolean;
  onStepChange: (index: number) => void;
  onTogglePlay: () => void;
  onOpenFullView?: () => void;
}

function InteractiveDiagramCanvas({
  nodes,
  edges,
  lanes,
  labels,
  isFullView = false,
  activeStepIndex,
  isPlaying,
  onStepChange,
  onTogglePlay,
  onOpenFullView,
}: InteractiveDiagramCanvasProps) {
  const { fitView, zoomIn, zoomOut } = useReactFlow();
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [copiedMermaid, setCopiedMermaid] = useState(false);

  const handleSelectNode = useCallback(
    (nodeId: string) => {
      setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId));
      const idx = nodes.findIndex((n) => n.id === nodeId);
      if (idx >= 0) {
        onStepChange(idx);
      }
    },
    [nodes, onStepChange],
  );

  const handleHoverNode = useCallback((nodeId: string | null) => {
    setHoveredNodeId(nodeId);
  }, []);

  const handleResetView = useCallback(() => {
    void fitView(FIT_VIEW_OPTIONS);
  }, [fitView]);

  const handleCopyMermaid = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(exportGraphAsMermaid(nodes, edges));
      setCopiedMermaid(true);
      setTimeout(() => setCopiedMermaid(false), 1800);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  }, [nodes, edges]);

  useEffect(() => {
    if (!isFullView) {
      return;
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        void zoomIn();
      } else if (event.key === "-") {
        event.preventDefault();
        void zoomOut();
      } else if (event.key === "0") {
        event.preventDefault();
        void fitView(FIT_VIEW_OPTIONS);
      } else if (event.key === " ") {
        event.preventDefault();
        onTogglePlay();
      } else if (event.key === "[") {
        event.preventDefault();
        onStepChange(Math.max(0, activeStepIndex - 1));
      } else if (event.key === "]") {
        event.preventDefault();
        onStepChange(Math.min(nodes.length - 1, activeStepIndex + 1));
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [
    isFullView,
    zoomIn,
    zoomOut,
    fitView,
    onTogglePlay,
    onStepChange,
    activeStepIndex,
    nodes.length,
  ]);

  const stepNode = nodes[activeStepIndex] ?? nodes[0];
  const activeNodeId = hoveredNodeId ?? selectedNodeId ?? (isPlaying ? stepNode?.id ?? null : null);

  const highlightedEdgeIds = useMemo(
    () => getConnectedEdgeIds(edges, activeNodeId),
    [edges, activeNodeId],
  );

  const flowNodes = useMemo(
    () =>
      buildFlowNodes(
        nodes,
        selectedNodeId ?? (isPlaying ? stepNode?.id ?? null : null),
        hoveredNodeId,
        handleSelectNode,
        handleHoverNode,
      ),
    [
      nodes,
      selectedNodeId,
      isPlaying,
      stepNode?.id,
      hoveredNodeId,
      handleSelectNode,
      handleHoverNode,
    ],
  );

  const flowEdges = useMemo(
    () => buildFlowEdges(edges, highlightedEdgeIds),
    [edges, highlightedEdgeIds],
  );

  const hoveredNode = useMemo(
    () => nodes.find((node) => node.id === hoveredNodeId) ?? null,
    [nodes, hoveredNodeId],
  );

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  return (
    <div className={cn(DATA_FLOW_DIAGRAM_STYLES.WRAPPER, isFullView && "flex h-full flex-col")}>
      <div
        aria-label="Interactive data flow diagram"
        className={cn(
          DATA_FLOW_DIAGRAM_STYLES.CANVAS_SHELL,
          isFullView && "min-h-0 flex-1 rounded-none border-0 touch-none",
        )}
      >
        <div className={DATA_FLOW_DIAGRAM_STYLES.TOP_BAR}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={DATA_FLOW_DIAGRAM_STYLES.HINT_PILL}>
              {labels.hintText}
            </span>
            {lanes.length > 0 && (
              <span className="hidden rounded-md border border-line bg-surface px-2.5 py-1 font-mono text-xs text-tertiary sm:inline-flex">
                Lanes: {lanes.join(" → ")}
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {isFullView && (
              <Button
                variant="outline"
                size="xs"
                leftIcon={<FiCopy className="h-3 w-3" />}
                onClick={handleCopyMermaid}
                className="border-line bg-surface text-foreground hover:border-primary/40 hover:text-primary"
              >
                {copiedMermaid ? "Copied Mermaid" : "Copy as Mermaid"}
              </Button>
            )}

            <Button
              variant="outline"
              size="xs"
              leftIcon={<FiMaximize2 className="h-3 w-3" />}
              onClick={handleResetView}
              aria-label={labels.resetViewLabel}
              className="border-line bg-surface text-foreground hover:border-primary/40 hover:text-primary"
            >
              {labels.resetViewLabel}
            </Button>

            {!isFullView && onOpenFullView && (
              <Button
                variant="primary"
                size="xs"
                onClick={onOpenFullView}
                aria-label="Open full view"
              >
                Open full view
              </Button>
            )}
          </div>
        </div>

        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={NODE_TYPES}
          fitView
          fitViewOptions={FIT_VIEW_OPTIONS}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={true}
          panOnDrag={true}
          zoomOnScroll={isFullView}
          zoomOnPinch={isFullView}
          zoomOnDoubleClick={isFullView}
          preventScrolling={isFullView}
          proOptions={{ hideAttribution: true }}
          onPaneClick={() => setSelectedNodeId(null)}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1}
            color="rgba(20, 32, 26, 0.16)"
          />
          {isFullView && <Controls />}
          {isFullView && <MiniMap className="hidden md:block" />}
        </ReactFlow>

        {hoveredNode && (
          <div
            role="tooltip"
            className={DATA_FLOW_DIAGRAM_STYLES.HOVER_TOOLTIP}
          >
            <p className={DATA_FLOW_DIAGRAM_STYLES.HOVER_TOOLTIP_SUMMARY}>
              <span className="font-semibold">{hoveredNode.title}:</span>{" "}
              {hoveredNode.summary}
            </p>
            {hoveredNode.fileRef && (
              <span className={DATA_FLOW_DIAGRAM_STYLES.HOVER_TOOLTIP_FILE}>
                {hoveredNode.fileRef}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Step Player under canvas */}
      {stepNode && (
        <div className="flex flex-col justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center">
          <div className="min-w-0 space-y-0.5">
            <p className="font-mono text-xs font-semibold text-primary">
              Step {activeStepIndex + 1} of {nodes.length}: {stepNode.title}
            </p>
            <p className="text-sm text-tertiary">{stepNode.summary}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              aria-label="Previous step"
              disabled={activeStepIndex === 0}
              onClick={() => onStepChange(Math.max(0, activeStepIndex - 1))}
            >
              <FiChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant={isPlaying ? "primary" : "outline"}
              size="sm"
              aria-label={isPlaying ? "Pause walkthrough" : "Play walkthrough"}
              leftIcon={
                isPlaying ? (
                  <FiPause className="h-3.5 w-3.5" />
                ) : (
                  <FiPlay className="h-3.5 w-3.5" />
                )
              }
              onClick={onTogglePlay}
            >
              {isPlaying ? "Pause" : "Play"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-label="Next step"
              disabled={activeStepIndex >= nodes.length - 1}
              onClick={() =>
                onStepChange(Math.min(nodes.length - 1, activeStepIndex + 1))
              }
            >
              <FiChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {selectedNode && (
        <DataFlowDetailPanel
          node={selectedNode}
          takeawayHeading={labels.takeawayHeading}
          codeSnippetHeading={labels.codeSnippetHeading}
          closeLabel={labels.closeDetailLabel}
          foundInCodeLabel={labels.foundInCodeLabel}
          inferredLabel={labels.inferredLabel}
          onClose={() => setSelectedNodeId(null)}
        />
      )}
    </div>
  );
}

export function DataFlowDiagram({
  nodes = [],
  edges = [],
  fallbackItems = [],
  labels,
}: DataFlowDiagramProps) {
  const mergedLabels = useMemo<Required<DataFlowDiagramLabels>>(
    () => ({ ...DEFAULT_LABELS, ...labels }),
    [labels],
  );
  const { stopScroll, startScroll } = useSmoothScroll();

  const layout = useMemo(
    () => validateAndLayoutDataFlow(nodes, edges),
    [nodes, edges],
  );

  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullView, setIsFullView] = useState(false);
  const [isRotatedFallback, setIsRotatedFallback] = useState(false);
  const triggerRef = useRef<HTMLDivElement | null>(null);

  // Auto-advance step player when playing
  useEffect(() => {
    if (!isPlaying || !layout) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveStepIndex((prev) =>
        prev >= layout.nodes.length - 1 ? 0 : prev + 1,
      );
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isPlaying, layout]);

  const closeFullView = useCallback(() => {
    setIsFullView(false);
    setIsRotatedFallback(false);
    try {
      if (typeof screen !== "undefined" && screen.orientation?.unlock) {
        screen.orientation.unlock();
      }
      if (typeof document !== "undefined" && document.fullscreenElement) {
        void document.exitFullscreen();
      }
    } catch {
      // Orientation/fullscreen unlock is best-effort
    }
    triggerRef.current?.focus();
  }, []);

  // Lock body scroll & Lenis while full view dialog is open + Esc to close
  useEffect(() => {
    if (!isFullView || typeof document === "undefined") {
      return;
    }
    stopScroll();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeFullView();
      }
    };
    window.addEventListener("keydown", handleEsc);

    return () => {
      window.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = prevOverflow;
      startScroll();
    };
  }, [isFullView, stopScroll, startScroll, closeFullView]);

  const handleRotateRequest = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (type: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock("landscape");
        return;
      }
    } catch {
      // Fallback to CSS 90-degree canvas rotation on iOS / unsupported browsers
    }
    setIsRotatedFallback((prev) => !prev);
  };

  if (!layout) {
    return <DataFlowFallbackFlow items={fallbackItems} />;
  }

  return (
    <div ref={triggerRef} tabIndex={-1} className="outline-none">
      <ReactFlowProvider>
        <InteractiveDiagramCanvas
          nodes={layout.nodes}
          edges={layout.edges}
          lanes={layout.lanes}
          labels={mergedLabels}
          activeStepIndex={Math.min(activeStepIndex, layout.nodes.length - 1)}
          isPlaying={isPlaying}
          onStepChange={setActiveStepIndex}
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          onOpenFullView={() => setIsFullView(true)}
        />
      </ReactFlowProvider>

      {isFullView &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Data Flow Explorer full view"
            data-lenis-prevent
            className="fixed inset-0 z-[100] flex h-[100dvh] flex-col overscroll-contain bg-background"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2.5">
              <p className="font-serif text-lg font-medium text-foreground">
                Data Flow Explorer
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<FiRotateCw className="h-3.5 w-3.5" />}
                  onClick={handleRotateRequest}
                  className="sm:hidden"
                >
                  {isRotatedFallback ? "Normal view" : "Rotate view"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<FiX className="h-4 w-4" />}
                  onClick={closeFullView}
                >
                  Close
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-b border-line bg-highlight-soft/40 px-4 py-2 text-xs text-foreground sm:hidden">
              <span>Rotate for a wider view</span>
              <button
                type="button"
                onClick={handleRotateRequest}
                className="font-semibold text-primary underline underline-offset-4 cursor-pointer"
              >
                Rotate
              </button>
            </div>

            <div
              className={cn(
                "min-h-0 flex-1 overflow-hidden",
                isRotatedFallback &&
                  "origin-center rotate-90 scale-[0.72]",
              )}
            >
              <ReactFlowProvider>
                <InteractiveDiagramCanvas
                  nodes={layout.nodes}
                  edges={layout.edges}
                  lanes={layout.lanes}
                  labels={mergedLabels}
                  isFullView
                  activeStepIndex={Math.min(
                    activeStepIndex,
                    layout.nodes.length - 1,
                  )}
                  isPlaying={isPlaying}
                  onStepChange={setActiveStepIndex}
                  onTogglePlay={() => setIsPlaying((prev) => !prev)}
                />
              </ReactFlowProvider>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
