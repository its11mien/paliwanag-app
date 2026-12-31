"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
} from "@xyflow/react";
import type { Edge, Node, ReactFlowInstance } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { FiMaximize2, FiX } from "react-icons/fi";
import type { FileMapEdge, FileMapGraph } from "@/lib/github/fileMap.github";
import { Button } from "@/shared/components/Button/Button";
import { useSmoothScroll } from "@/shared/components/SmoothScrollProvider/SmoothScrollProvider";
import { cn } from "@/shared/utils/cn.utils";

export interface FileMapDiagramProps {
  fileMap: FileMapGraph;
  onSelectFile?: (filePath: string) => void;
}

const FIT_INIT_OPTIONS = {
  padding: 0.22,
  minZoom: 0.2,
  maxZoom: 1.05,
  duration: 0,
} as const;

const FIT_RESET_OPTIONS = {
  padding: 0.22,
  minZoom: 0.2,
  maxZoom: 1.05,
  duration: 240,
} as const;

const PRO_OPTIONS = { hideAttribution: true } as const;

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const formatEdgeRelationship = (edge: FileMapEdge): string => {
  if (edge.isCycle) {
    return "circular import";
  }
  if (edge.kind === "shares_table") {
    return edge.label ?? "shares SQL table";
  }
  if (edge.kind === "type_import") {
    return "type-only import";
  }
  if (edge.kind === "dynamic_import") {
    return "dynamic import";
  }
  return "static import";
};

interface FileMapCanvasInnerProps extends FileMapDiagramProps {
  isFullView?: boolean;
  onOpenFullView?: () => void;
}

function FileMapCanvasInner({
  fileMap,
  onSelectFile,
  isFullView = false,
  onOpenFullView,
}: FileMapCanvasInnerProps) {
  const { fitView } = useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  const handleInit = useCallback((instance: ReactFlowInstance) => {
    window.requestAnimationFrame(() => {
      void instance.fitView(FIT_INIT_OPTIONS);
    });
  }, []);

  useEffect(() => {
    if (!nodesInitialized) return;
    const rafId = window.requestAnimationFrame(() => {
      void fitView(FIT_INIT_OPTIONS);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [nodesInitialized, fileMap, isFullView, fitView]);

  const handleResetView = useCallback(() => {
    void fitView(FIT_RESET_OPTIONS);
  }, [fitView]);

  const nodeLabelById = useMemo(
    () => new Map(fileMap.nodes.map((node) => [node.id, node.label])),
    [fileMap.nodes],
  );

  const hoveredEdge = useMemo(
    () => fileMap.edges.find((e) => e.id === hoveredEdgeId) ?? null,
    [fileMap.edges, hoveredEdgeId],
  );

  const flowNodes = useMemo<Node[]>(() => {
    const cols = Math.max(
      2,
      Math.min(4, Math.ceil(Math.sqrt(fileMap.nodes.length))),
    );
    return fileMap.nodes.map((node, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const borderColor = node.isInCycle
        ? "var(--sem-amber-border)"
        : node.isUnscanned
          ? "var(--line)"
          : node.isEntry
            ? "var(--sem-blue-border)"
            : "var(--line)";

      return {
        id: node.id,
        position: { x: col * 268 + 32, y: row * 120 + 32 },
        draggable: false,
        data: {
          label: (
            <div className="min-w-0 text-left">
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate font-mono text-xs font-semibold text-text-1">
                  {node.label}
                </span>
                {node.isInCycle && (
                  <span className="shrink-0 rounded border border-sem-amber-border bg-sem-amber-bg px-1 py-0.5 font-mono text-[10px] font-semibold text-sem-amber-text">
                    cycle
                  </span>
                )}
                {node.isUnscanned && (
                  <span className="shrink-0 rounded border border-line bg-surface-2 px-1 py-0.5 font-mono text-[10px] text-text-3">
                    not scanned
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate font-mono text-[11px] text-text-3">
                {node.packageGroup
                  ? `${node.packageGroup} · ${node.path}`
                  : node.path}
              </p>
            </div>
          ),
        },
        style: {
          width: 220,
          padding: "10px 12px",
          borderRadius: 8,
          backgroundColor: "var(--surface-1)",
          color: "var(--text-1)",
          border: `1px ${node.isUnscanned ? "dashed" : "solid"} ${borderColor}`,
          boxShadow: "none",
          cursor: node.isUnscanned ? "default" : "pointer",
        },
      };
    });
  }, [fileMap.nodes]);

  // Keep edge canvas clean (no overlapping inline text across columns);
  // show exact relationship cleanly in the hover chip above the canvas.
  const flowEdges = useMemo<Edge[]>(
    () =>
      fileMap.edges.map((edge) => {
        const isHovered = edge.id === hoveredEdgeId;
        const stroke = edge.isCycle
          ? "var(--sem-amber-rule)"
          : edge.kind === "shares_table"
            ? "var(--sem-emerald-rule)"
            : edge.kind === "type_import"
              ? "var(--text-3)"
              : "var(--text-2)";

        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: "smoothstep",
          interactionWidth: 20,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
            width: 15,
            height: 15,
          },
          style: {
            stroke,
            strokeWidth: isHovered ? 2.5 : edge.isCycle ? 2 : 1.5,
            strokeDasharray:
              edge.kind === "type_import" ||
              edge.kind === "shares_table" ||
              edge.isCycle
                ? "5 4"
                : undefined,
          },
        };
      }),
    [fileMap.edges, hoveredEdgeId],
  );

  return (
    <div
      className={cn(
        "space-y-3 select-none",
        isFullView && "flex h-full flex-col space-y-0",
      )}
    >
      {!isFullView && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-3">
          <span>
            Static import links only
            {fileMap.hasTableLinks
              ? " (+ shared SQL tables detected)"
              : ""}
            . Hover an arrow to inspect the link.
          </span>
          <div className="flex flex-wrap items-center gap-2 font-mono">
            {fileMap.cycles.length > 0 && (
              <span className="rounded border border-sem-amber-border bg-sem-amber-bg px-2 py-0.5 text-sem-amber-text">
                {fileMap.cycles.length} circular{" "}
                {fileMap.cycles.length === 1 ? "import" : "imports"}
              </span>
            )}
            {fileMap.overflowCount > 0 && (
              <span className="rounded border border-line bg-surface-2 px-2 py-0.5 text-text-2">
                +{fileMap.overflowCount} more files
              </span>
            )}
          </div>
        </div>
      )}

      <div
        aria-label="Static file import map"
        className={cn(
          "flex flex-col overflow-hidden rounded-lg border border-line bg-surface-page",
          isFullView
            ? "min-h-0 flex-1 rounded-none border-0 touch-none"
            : "h-[400px] w-full lg:h-[480px]",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
          <div className="flex min-w-0 items-center gap-2 text-xs text-text-3">
            {hoveredEdge ? (
              <span
                role="status"
                className="inline-flex max-w-full items-center gap-1.5 truncate rounded border border-line bg-surface-2 px-2 py-0.5 font-mono text-[11px] font-medium text-text-1"
              >
                <span className="truncate">
                  {nodeLabelById.get(hoveredEdge.source) ?? hoveredEdge.source} →{" "}
                  {nodeLabelById.get(hoveredEdge.target) ?? hoveredEdge.target}
                </span>
                <span className="text-text-3">·</span>
                <span className="shrink-0 text-text-2">
                  {formatEdgeRelationship(hoveredEdge)}
                </span>
              </span>
            ) : (
              <span>Drag to pan · Scroll to zoom</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              leftIcon={<FiMaximize2 className="h-3 w-3" />}
              onClick={handleResetView}
              aria-label="Reset view"
              className="border-line bg-surface text-foreground hover:border-primary/40 hover:text-primary"
            >
              Reset view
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

        <div className="relative min-h-0 flex-1">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            fitView
            fitViewOptions={FIT_INIT_OPTIONS}
            minZoom={0.2}
            maxZoom={1.5}
            onInit={handleInit}
            nodesDraggable={false}
            nodesConnectable={false}
            panOnDrag={true}
            zoomOnScroll={true}
            panOnScroll={false}
            zoomOnPinch={true}
            zoomOnDoubleClick={true}
            preventScrolling={isFullView}
            proOptions={PRO_OPTIONS}
            className="bg-surface-page"
            onEdgeMouseEnter={(_, edge) => setHoveredEdgeId(edge.id)}
            onEdgeMouseLeave={() => setHoveredEdgeId(null)}
            onNodeClick={(_, node) => {
              const matched = fileMap.nodes.find((n) => n.id === node.id);
              if (matched && !matched.isUnscanned) {
                onSelectFile?.(matched.path);
              }
            }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1}
              color="var(--line)"
            />
            <Controls
              showInteractive={false}
              position="bottom-right"
              className="!border !border-line !bg-surface !shadow-none [&>button]:!h-9 [&>button]:!w-9 [&>button]:!border-line [&>button]:!bg-surface [&>button]:!text-foreground [&>button:hover]:!bg-background"
            />
          </ReactFlow>
        </div>
      </div>
    </div>
  );
}

export function FileMapDiagram(props: FileMapDiagramProps) {
  const [isFullView, setIsFullView] = useState(false);
  const { stopScroll, startScroll } = useSmoothScroll();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    if (!isFullView || typeof document === "undefined") {
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    stopScroll();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFullView(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      startScroll();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFullView, stopScroll, startScroll]);

  return (
    <>
      <ReactFlowProvider>
        <FileMapCanvasInner
          {...props}
          onOpenFullView={() => setIsFullView(true)}
        />
      </ReactFlowProvider>

      {isClient &&
        isFullView &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Full view file import map"
            data-lenis-prevent
            className="fixed inset-0 z-50 flex flex-col bg-surface overscroll-contain"
          >
            <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
              <div>
                <h3 className="font-serif text-lg font-medium text-foreground">
                  File Map Explorer
                </h3>
                <p className="text-xs text-text-3">
                  Static import links · Scroll to zoom, drag to pan, Esc to close
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<FiX className="h-4 w-4" />}
                onClick={() => setIsFullView(false)}
                aria-label="Close full view"
              >
                Close
              </Button>
            </div>

            <div className="min-h-0 flex-1">
              <ReactFlowProvider>
                <FileMapCanvasInner {...props} isFullView={true} />
              </ReactFlowProvider>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
