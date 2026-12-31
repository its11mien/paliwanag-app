"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
} from "@xyflow/react";
import type {
  Edge,
  EdgeTypes,
  NodeTypes,
  ReactFlowInstance,
} from "@xyflow/react";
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
  DataFlowGraph,
  DataFlowNodeItem,
  NoteItem,
} from "@/lib/types/notes.types";
import { Button } from "@/shared/components/Button/Button";
import { useSmoothScroll } from "@/shared/components/SmoothScrollProvider/SmoothScrollProvider";
import { cn } from "@/shared/utils/cn.utils";
import { DataFlowDetailPanel } from "./DataFlowDetailPanel";
import { SWIMLANE_VISUALS } from "./dataFlowDiagram.constants";
import { DATA_FLOW_DIAGRAM_STYLES } from "./dataFlowDiagram.styles";
import {
  buildFlowEdges,
  buildStableFlowNodes,
} from "./dataFlowDiagram.utils";
import type { DataFlowFlowNode } from "./dataFlowDiagram.utils";
import { DataFlowFallbackFlow } from "./DataFlowFallbackFlow";
import {
  computeEdgePillPlacements,
  exportGraphAsMermaid,
  extractJobLifecycle,
  normalizeDataFlowStories,
  validateAndLayoutDataFlow,
} from "./dataFlowLayout.utils";
import type { DataFlowLane, NormalizedDataFlowStep } from "./dataFlowLayout.utils";
import { DataFlowNodeCard } from "./DataFlowNodeCard";
import { DataFlowNumberedEdge } from "./DataFlowNumberedEdge";
import {
  createDataFlowInteractionStore,
  useDataFlowStoreState,
} from "./dataFlowStore";
import type { DataFlowInteractionStore } from "./dataFlowStore";

// Module-scoped React Flow constants to prevent re-creating references on render.
const NODE_TYPES: NodeTypes = {
  dataFlowNode: DataFlowNodeCard,
};

const EDGE_TYPES: EdgeTypes = {
  numbered: DataFlowNumberedEdge,
};

const PRO_OPTIONS = { hideAttribution: true } as const;

const FIT_VIEW_INIT_OPTIONS = {
  padding: 0.22,
  minZoom: 0.2,
  maxZoom: 1.05,
  duration: 0,
} as const;

const FIT_VIEW_OPTIONS = {
  padding: 0.22,
  minZoom: 0.2,
  maxZoom: 1.05,
  duration: 240,
} as const;

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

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
  graph?: DataFlowGraph;
  fallbackItems?: readonly NoteItem[];
  labels?: DataFlowDiagramLabels;
}

const DEFAULT_LABELS: Required<DataFlowDiagramLabels> = {
  hintText: "Drag to pan · Ctrl+wheel or open full view to zoom",
  resetViewLabel: "Reset view",
  takeawayHeading: "Why this matters",
  codeSnippetHeading: "Code snippet",
  closeDetailLabel: "Close node details",
  foundInCodeLabel: "Found in code",
  inferredLabel: "Inferred - check this",
};

interface HoverTooltipProps {
  nodes: readonly DataFlowNodeItem[];
  store: DataFlowInteractionStore;
}

const DataFlowHoverTooltip = memo(function DataFlowHoverTooltip({
  nodes,
  store,
}: HoverTooltipProps) {
  const { hoveredNodeId } = useDataFlowStoreState(store);
  const hoveredNode = useMemo(
    () => nodes.find((node) => node.id === hoveredNodeId) ?? null,
    [nodes, hoveredNodeId],
  );

  if (!hoveredNode) {
    return null;
  }

  return (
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
  );
});

interface SelectedDetailOverlayProps {
  nodes: readonly DataFlowNodeItem[];
  store: DataFlowInteractionStore;
  labels: Required<DataFlowDiagramLabels>;
  isFullView: boolean;
}

const SelectedDetailOverlay = memo(function SelectedDetailOverlay({
  nodes,
  store,
  labels,
  isFullView,
}: SelectedDetailOverlayProps) {
  const { selectedNodeId } = useDataFlowStoreState(store);
  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  if (!selectedNode) {
    return null;
  }

  if (isFullView) {
    return (
      <div
        data-lenis-prevent
        className="pointer-events-auto absolute inset-x-3 bottom-20 z-20 max-h-[45dvh] overflow-y-auto rounded-lg border border-line bg-surface shadow-lg lg:inset-x-auto lg:bottom-20 lg:right-4 lg:top-16 lg:max-h-none lg:w-[380px]"
      >
        <DataFlowDetailPanel
          node={selectedNode}
          takeawayHeading={labels.takeawayHeading}
          codeSnippetHeading={labels.codeSnippetHeading}
          closeLabel={labels.closeDetailLabel}
          foundInCodeLabel={labels.foundInCodeLabel}
          inferredLabel={labels.inferredLabel}
          onClose={() => store.setSelectedNodeId(null)}
        />
      </div>
    );
  }

  return (
    <DataFlowDetailPanel
      node={selectedNode}
      takeawayHeading={labels.takeawayHeading}
      codeSnippetHeading={labels.codeSnippetHeading}
      closeLabel={labels.closeDetailLabel}
      foundInCodeLabel={labels.foundInCodeLabel}
      inferredLabel={labels.inferredLabel}
      onClose={() => store.setSelectedNodeId(null)}
    />
  );
});

interface DataDiffCardProps {
  step: NormalizedDataFlowStep;
}

const DataDiffCard = memo(function DataDiffCard({ step }: DataDiffCardProps) {
  if (!step.dataIn && !step.dataOut) {
    return null;
  }

  const changedSet = new Set(step.changed);
  const inKeys = new Set(Object.keys(step.dataIn ?? {}));

  return (
    <div className="rounded-lg border border-line bg-background p-3.5">
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-tertiary">
        Data at this step
      </p>
      <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {step.dataIn && (
          <div className="rounded-md border border-line bg-surface p-2.5">
            <p className="font-mono text-xs text-tertiary">Before</p>
            <pre className="mt-1 overflow-x-auto font-mono text-xs leading-relaxed text-foreground">
              {JSON.stringify(step.dataIn, null, 2)}
            </pre>
          </div>
        )}
        {step.dataOut && (
          <div className="rounded-md border border-line bg-surface p-2.5">
            <p className="font-mono text-xs text-tertiary">After</p>
            <div className="mt-1 space-y-0.5 font-mono text-xs leading-relaxed">
              {Object.entries(step.dataOut).map(([key, value]) => {
                const isAdded = !inKeys.has(key);
                const isChanged = changedSet.has(key);
                return (
                  <div
                    key={key}
                    className={cn(
                      "rounded px-1.5 py-0.5",
                      isAdded
                        ? "bg-success-soft text-success"
                        : isChanged
                          ? "bg-warning-soft text-warning"
                          : "text-foreground",
                    )}
                  >
                    <span className="font-semibold">{key}:</span>{" "}
                    <span>{JSON.stringify(value)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

interface InteractiveDiagramCanvasProps {
  nodes: readonly DataFlowNodeItem[];
  edges: readonly DataFlowEdgeItem[];
  steps: readonly NormalizedDataFlowStep[];
  lanes: readonly string[];
  labels: Required<DataFlowDiagramLabels>;
  store: DataFlowInteractionStore;
  isFullView?: boolean;
  activeStepIndex: number;
  isPlaying: boolean;
  readingLevel: "simple" | "technical";
  showFailurePaths: boolean;
  onStepChange: (index: number) => void;
  onTogglePlay: () => void;
  onOpenFullView?: () => void;
}

function InteractiveDiagramCanvas({
  nodes,
  edges,
  steps,
  lanes,
  labels,
  store,
  isFullView = false,
  activeStepIndex,
  isPlaying,
  readingLevel,
  showFailurePaths,
  onStepChange,
  onTogglePlay,
  onOpenFullView,
}: InteractiveDiagramCanvasProps) {
  const { fitView, setCenter, getZoom, zoomIn, zoomOut } = useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const [copiedMermaid, setCopiedMermaid] = useState(false);
  const hasUserMovedRef = useRef(false);
  const prevStepIndexRef = useRef<number>(activeStepIndex);

  const handleSelectNode = useCallback(
    (nodeId: string) => {
      const currentSelected = store.getSnapshot().selectedNodeId;
      store.setSelectedNodeId(currentSelected === nodeId ? null : nodeId);
      const idx = steps.findIndex((s) => s.nodeId === nodeId);
      if (idx >= 0) {
        onStepChange(idx);
      }
    },
    [store, steps, onStepChange],
  );

  const handleHoverNode = useCallback(
    (nodeId: string | null) => {
      store.setHoveredNodeId(nodeId);
    },
    [store],
  );

  const handleInit = useCallback(
    (instance: ReactFlowInstance<DataFlowFlowNode, Edge>) => {
      window.requestAnimationFrame(() => {
        void instance.fitView(FIT_VIEW_INIT_OPTIONS);
      });
    },
    [],
  );

  // Re-fit once custom nodes are measured in the DOM so outer nodes never clip
  useEffect(() => {
    if (!nodesInitialized || hasUserMovedRef.current) {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      void fitView(FIT_VIEW_INIT_OPTIONS);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [nodesInitialized, nodes, fitView]);

  const handleResetView = useCallback(() => {
    hasUserMovedRef.current = false;
    void fitView(FIT_VIEW_OPTIONS);
  }, [fitView]);

  // Debounced resize refit ONLY if user has not manually panned/zoomed.
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (hasUserMovedRef.current) {
        return;
      }
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        void fitView(FIT_VIEW_OPTIONS);
      }, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [fitView]);

  // Pan explicitly ONLY on step change (never on hover!).
  useEffect(() => {
    const step = steps[activeStepIndex];
    store.setActiveStep(step?.nodeId ?? null, isPlaying || activeStepIndex > 0);

    if (prevStepIndexRef.current !== activeStepIndex && step) {
      prevStepIndexRef.current = activeStepIndex;
      const targetNode = nodes.find((n) => n.id === step.nodeId);
      if (targetNode?.position) {
        const currentZoom = Math.min(1, Math.max(0.55, getZoom()));
        void setCenter(
          targetNode.position.x + 112,
          targetNode.position.y + 36,
          { zoom: currentZoom, duration: 400 },
        );
      }
    }
  }, [activeStepIndex, isPlaying, nodes, steps, store, setCenter, getZoom]);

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
        handleResetView();
      } else if (event.key === " ") {
        event.preventDefault();
        onTogglePlay();
      } else if (event.key === "[" || event.key === "ArrowLeft") {
        event.preventDefault();
        onStepChange(Math.max(0, activeStepIndex - 1));
      } else if (event.key === "]" || event.key === "ArrowRight") {
        event.preventDefault();
        onStepChange(Math.min(steps.length - 1, activeStepIndex + 1));
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [
    isFullView,
    zoomIn,
    zoomOut,
    handleResetView,
    onTogglePlay,
    onStepChange,
    activeStepIndex,
    steps.length,
  ]);

  // Filter failure edges only when toggle is off.
  const visibleEdges = useMemo(
    () =>
      showFailurePaths
        ? edges
        : edges.filter((e) => !/retry|dlq|fail|error/i.test(e.label ?? "")),
    [edges, showFailurePaths],
  );

  const activeStepEdgeIds = useMemo(() => {
    const step = steps[activeStepIndex];
    if (!step) {
      return new Set<string>();
    }
    if (step.edgeId) {
      return new Set([step.edgeId]);
    }
    const outgoing = visibleEdges.find((e) => e.source === step.nodeId);
    return outgoing ? new Set([outgoing.id]) : new Set<string>();
  }, [steps, activeStepIndex, visibleEdges]);

  // Memoize nodes by graph data only; edges highlight ONLY active step (never hover!).
  const flowNodes = useMemo(
    () => buildStableFlowNodes(nodes, store, handleSelectNode, handleHoverNode),
    [nodes, store, handleSelectNode, handleHoverNode],
  );

  const edgePills = useMemo(
    () => computeEdgePillPlacements(nodes, visibleEdges),
    [nodes, visibleEdges],
  );

  const flowEdges = useMemo(
    () => buildFlowEdges(visibleEdges, activeStepEdgeIds, edgePills),
    [visibleEdges, activeStepEdgeIds, edgePills],
  );

  const lifecycle = useMemo(
    () => extractJobLifecycle(nodes, steps),
    [nodes, steps],
  );

  const currentStep = steps[activeStepIndex] ?? steps[0];

  return (
    <div
      className={cn(
        DATA_FLOW_DIAGRAM_STYLES.WRAPPER,
        "select-none",
        isFullView && "relative flex h-full flex-col space-y-0",
      )}
    >
      <div
        aria-label="Interactive data flow diagram"
        style={{ contain: "layout paint" }}
        className={cn(
          DATA_FLOW_DIAGRAM_STYLES.CANVAS_SHELL,
          "flex flex-col",
          isFullView && "min-h-0 flex-1 rounded-none border-0 touch-none",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={DATA_FLOW_DIAGRAM_STYLES.HINT_PILL}>
              {labels.hintText}
            </span>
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

        {/* Derived lane header strip in normal flow above the canvas so node #1 never overlaps it */}
        {lanes.length > 0 && (
          <div
            aria-label="Architecture swimlanes"
            className="hidden flex-wrap gap-2 border-b border-line bg-surface-page px-3 py-2 sm:flex"
          >
            {(lanes as readonly DataFlowLane[]).map((lane) => {
              const visual = SWIMLANE_VISUALS[lane];
              const LaneIcon = visual.Icon;
              return (
                <div
                  key={lane}
                  className={cn(
                    "flex flex-1 min-w-[120px] items-center gap-1.5 rounded-md border border-t-[3px] px-2.5 py-1.5 text-xs font-semibold",
                    visual.borderClass,
                    visual.topRuleClass,
                    visual.tintClass,
                    visual.headerTextClass,
                  )}
                >
                  <LaneIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span>{visual.label}</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="relative min-h-0 flex-1">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            fitView
            fitViewOptions={FIT_VIEW_INIT_OPTIONS}
            minZoom={0.2}
            maxZoom={1.5}
            onInit={handleInit}
            className="bg-surface-page"
            onMoveStart={(event) => {
              if (event) {
                hasUserMovedRef.current = true;
              }
            }}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={true}
            panOnDrag={true}
            zoomOnScroll={isFullView}
            panOnScroll={false}
            zoomActivationKeyCode={isFullView ? null : "Control"}
            zoomOnPinch={isFullView}
            zoomOnDoubleClick={isFullView}
            preventScrolling={isFullView}
            proOptions={PRO_OPTIONS}
            onPaneClick={() => store.setSelectedNodeId(null)}
          >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1}
            color="var(--line, rgba(20, 32, 26, 0.14))"
          />
          {isFullView && <Controls />}
          {isFullView && nodes.length > 8 && (
            <MiniMap className="hidden md:block" />
          )}
          </ReactFlow>

          <DataFlowHoverTooltip nodes={nodes} store={store} />
        </div>
      </div>

      {/* Step Player pinned at bottom */}
      {currentStep && (
        <div
          className={cn(
            "flex flex-col justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center",
            isFullView &&
              "min-h-[64px] shrink-0 rounded-none border-x-0 border-b-0",
          )}
        >
          <div className="min-w-0 space-y-0.5">
            <p className="font-mono text-xs font-semibold text-primary">
              Step {activeStepIndex + 1} of {steps.length}: {currentStep.title}
            </p>
            <p className="text-sm text-tertiary">
              {readingLevel === "simple"
                ? currentStep.plain
                : currentStep.technical}
            </p>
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
              disabled={activeStepIndex >= steps.length - 1}
              onClick={() =>
                onStepChange(Math.min(steps.length - 1, activeStepIndex + 1))
              }
            >
              <FiChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Job / State lifecycle strip (only shown when code has status values) */}
      {!isFullView && lifecycle && (
        <div
          aria-label="Job state lifecycle"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-1 px-4 py-2.5 text-xs"
        >
          <span className="font-mono font-semibold uppercase tracking-wider text-text-3">
            Job lifecycle
          </span>
          <div className="flex flex-wrap items-center gap-1.5 font-mono">
            {lifecycle.happyStates.map((state, idx) => (
              <span key={state} className="inline-flex items-center gap-1.5">
                <span className="rounded border border-line bg-surface-2 px-2 py-0.5 text-text-1">
                  {state}
                </span>
                {idx < lifecycle.happyStates.length - 1 && (
                  <span aria-hidden="true" className="text-text-3">
                    →
                  </span>
                )}
              </span>
            ))}
            {lifecycle.retryTarget && (
              <span className="ml-1 rounded border border-sem-amber-border bg-sem-amber-bg px-2 py-0.5 text-sem-amber-text">
                retry → {lifecycle.retryTarget}
              </span>
            )}
            {lifecycle.terminalFailure && (
              <span className="rounded border border-sem-red-border bg-sem-red-bg px-2 py-0.5 text-sem-red-text">
                {lifecycle.terminalFailure}
              </span>
            )}
          </div>
        </div>
      )}

      {!isFullView && currentStep && readingLevel === "technical" && (
        <DataDiffCard step={currentStep} />
      )}

      <SelectedDetailOverlay
        nodes={nodes}
        store={store}
        labels={labels}
        isFullView={isFullView}
      />
    </div>
  );
}

export function DataFlowDiagram({
  nodes = [],
  edges = [],
  graph,
  fallbackItems = [],
  labels,
}: DataFlowDiagramProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const mergedLabels = useMemo<Required<DataFlowDiagramLabels>>(
    () => ({ ...DEFAULT_LABELS, ...labels }),
    [labels],
  );
  const { stopScroll, startScroll } = useSmoothScroll();

  const stories = useMemo(
    () => normalizeDataFlowStories(graph, nodes, edges),
    [graph, nodes, edges],
  );
  const [selectedFlowIndex, setSelectedFlowIndex] = useState(0);
  const safeFlowIndex = Math.min(
    selectedFlowIndex,
    Math.max(0, stories.length - 1),
  );
  const activeStory = stories[safeFlowIndex];

  const layout = useMemo(
    () =>
      activeStory
        ? validateAndLayoutDataFlow(activeStory.nodes, activeStory.edges)
        : null,
    [activeStory],
  );

  const [store] = useState<DataFlowInteractionStore>(() =>
    createDataFlowInteractionStore(),
  );
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [readingLevel, setReadingLevel] = useState<"simple" | "technical">(
    "simple",
  );
  const [showFailurePaths, setShowFailurePaths] = useState(true);
  const [isFullView, setIsFullView] = useState(false);
  const [isRotatedFallback, setIsRotatedFallback] = useState(false);
  const triggerRef = useRef<HTMLDivElement | null>(null);

  const steps = useMemo(
    () => activeStory?.steps ?? [],
    [activeStory],
  );

  // Auto-advance step player when playing
  useEffect(() => {
    if (!isPlaying || steps.length === 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveStepIndex((prev) =>
        prev >= steps.length - 1 ? 0 : prev + 1,
      );
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isPlaying, steps.length]);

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
      // Best-effort unlock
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
      // Fallback to CSS 90-degree canvas rotation
    }
    setIsRotatedFallback((prev) => !prev);
  };

  if (!layout || !activeStory) {
    return <DataFlowFallbackFlow items={fallbackItems} />;
  }

  if (!isClient) {
    return (
      <div
        aria-label="Loading data flow diagram"
        className={DATA_FLOW_DIAGRAM_STYLES.CANVAS_SHELL}
      />
    );
  }

  const safeStepIndex = Math.min(activeStepIndex, Math.max(0, steps.length - 1));

  return (
    <div ref={triggerRef} tabIndex={-1} className="space-y-4 outline-none">
      {/* Comprehension toolbar: flow tabs + Simple/Technical + Failure paths */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {stories.length > 1 &&
            stories.map((story, idx) => (
              <Button
                key={story.id}
                variant={safeFlowIndex === idx ? "primary" : "outline"}
                size="xs"
                onClick={() => {
                  setSelectedFlowIndex(idx);
                  setActiveStepIndex(0);
                  setIsPlaying(false);
                  store.setSelectedNodeId(null);
                }}
              >
                {story.title}
              </Button>
            ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Reading level"
            className="inline-flex rounded-md border border-line bg-background p-0.5"
          >
            <button
              type="button"
              aria-pressed={readingLevel === "simple"}
              onClick={() => setReadingLevel("simple")}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                readingLevel === "simple"
                  ? "bg-primary text-primary-foreground"
                  : "text-tertiary hover:text-foreground",
              )}
            >
              Simple
            </button>
            <button
              type="button"
              aria-pressed={readingLevel === "technical"}
              onClick={() => setReadingLevel("technical")}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                readingLevel === "technical"
                  ? "bg-primary text-primary-foreground"
                  : "text-tertiary hover:text-foreground",
              )}
            >
              Technical
            </button>
          </div>

          <Button
            variant={showFailurePaths ? "outline" : "ghost"}
            size="xs"
            aria-pressed={showFailurePaths}
            onClick={() => setShowFailurePaths((prev) => !prev)}
            className={cn(
              showFailurePaths && "border-warning/50 text-warning",
            )}
          >
            Failure paths
          </Button>
        </div>
      </div>

      {/* Trigger / Outcome summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-background px-3.5 py-2 text-xs text-tertiary">
        <span>
          <strong className="font-semibold text-foreground">Starts:</strong>{" "}
          {activeStory.trigger}
        </span>
        <span>
          <strong className="font-semibold text-foreground">Ends:</strong>{" "}
          {activeStory.outcome}
        </span>
      </div>

      <ReactFlowProvider>
        <InteractiveDiagramCanvas
          nodes={layout.nodes}
          edges={layout.edges}
          steps={steps}
          lanes={layout.lanes}
          labels={mergedLabels}
          store={store}
          activeStepIndex={safeStepIndex}
          isPlaying={isPlaying}
          readingLevel={readingLevel}
          showFailurePaths={showFailurePaths}
          onStepChange={setActiveStepIndex}
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          onOpenFullView={() => setIsFullView(true)}
        />
      </ReactFlowProvider>

      {isFullView &&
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
                {activeStory.title}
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
                isRotatedFallback && "origin-center rotate-90 scale-[0.72]",
              )}
            >
              <ReactFlowProvider>
                <InteractiveDiagramCanvas
                  nodes={layout.nodes}
                  edges={layout.edges}
                  steps={steps}
                  lanes={layout.lanes}
                  labels={mergedLabels}
                  store={store}
                  isFullView
                  activeStepIndex={safeStepIndex}
                  isPlaying={isPlaying}
                  readingLevel={readingLevel}
                  showFailurePaths={showFailurePaths}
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
