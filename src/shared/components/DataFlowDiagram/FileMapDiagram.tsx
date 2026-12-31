"use client";

import { useEffect, useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
} from "@xyflow/react";
import type { Edge, Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { FileMapGraph } from "@/lib/github/fileMap.github";
import { cn } from "@/shared/utils/cn.utils";

export interface FileMapDiagramProps {
  fileMap: FileMapGraph;
  onSelectFile?: (filePath: string) => void;
}

const FIT_OPTIONS = {
  padding: 0.22,
  minZoom: 0.4,
  maxZoom: 1.05,
  duration: 0,
} as const;

const PRO_OPTIONS = { hideAttribution: true } as const;

function FileMapCanvasInner({ fileMap, onSelectFile }: FileMapDiagramProps) {
  const { fitView } = useReactFlow();
  const nodesInitialized = useNodesInitialized();

  useEffect(() => {
    if (!nodesInitialized) return;
    const rafId = window.requestAnimationFrame(() => {
      void fitView(FIT_OPTIONS);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [nodesInitialized, fileMap, fitView]);

  const flowNodes = useMemo<Node[]>(() => {
    const cols = Math.max(2, Math.min(4, Math.ceil(Math.sqrt(fileMap.nodes.length))));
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
        position: { x: col * 250 + 24, y: row * 108 + 24 },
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
                {node.packageGroup ? `${node.packageGroup} · ${node.path}` : node.path}
              </p>
            </div>
          ),
        },
        style: {
          width: 214,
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

  // Unnumbered File Map edges (imports have no execution order)
  const flowEdges = useMemo<Edge[]>(
    () =>
      fileMap.edges.map((edge) => {
        const stroke = edge.isCycle
          ? "var(--sem-amber-rule)"
          : edge.kind === "shares_table"
            ? "var(--sem-emerald-rule)"
            : edge.kind === "type_import"
              ? "var(--text-3)"
              : "var(--text-2)";

        const edgeLabel = edge.isCycle
          ? "cycle"
          : edge.kind === "shares_table"
            ? edge.label
            : edge.kind === "type_import"
              ? "type"
              : edge.kind === "dynamic_import"
                ? "dynamic"
                : undefined;

        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: "smoothstep",
          label: edgeLabel,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
            width: 15,
            height: 15,
          },
          style: {
            stroke,
            strokeWidth: edge.isCycle ? 2 : 1.5,
            strokeDasharray:
              edge.kind === "type_import" ||
              edge.kind === "shares_table" ||
              edge.isCycle
                ? "5 4"
                : undefined,
          },
          labelStyle: {
            fill: "var(--text-2)",
            fontSize: 11,
            fontWeight: 600,
            fontFamily: "var(--font-mono), ui-monospace, monospace",
          },
          labelBgStyle: {
            fill: "var(--surface-1)",
            stroke: "var(--line)",
            strokeWidth: 1,
          },
          labelBgPadding: [6, 3],
          labelBgBorderRadius: 4,
        };
      }),
    [fileMap.edges],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-3">
        <span>
          Static import links only
          {fileMap.hasTableLinks
            ? " (+ shared SQL tables detected)"
            : ""}
          .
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

      <div
        aria-label="Static file import map"
        className={cn(
          "relative h-[380px] w-full overflow-hidden rounded-lg border border-line bg-surface-page lg:h-[460px]",
        )}
      >
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          fitView
          fitViewOptions={FIT_OPTIONS}
          nodesDraggable={false}
          nodesConnectable={false}
          panOnDrag={true}
          zoomOnScroll={false}
          panOnScroll={false}
          zoomActivationKeyCode="Control"
          preventScrolling={false}
          proOptions={PRO_OPTIONS}
          className="bg-surface-page"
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
        </ReactFlow>
      </div>
    </div>
  );
}

export function FileMapDiagram(props: FileMapDiagramProps) {
  return (
    <ReactFlowProvider>
      <FileMapCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
