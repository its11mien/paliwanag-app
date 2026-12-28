"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Background,
  BackgroundVariant,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import type { NodeTypes } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { FiMaximize2 } from "react-icons/fi";
import type {
  DataFlowEdgeItem,
  DataFlowNodeItem,
  NoteItem,
} from "@/lib/types/notes.types";
import { Button } from "@/shared/components/Button/Button";
import { DataFlowDetailPanel } from "./DataFlowDetailPanel";
import { DATA_FLOW_DIAGRAM_STYLES } from "./dataFlowDiagram.styles";
import {
  buildFlowEdges,
  buildFlowNodes,
  getConnectedEdgeIds,
} from "./dataFlowDiagram.utils";
import { DataFlowFallbackFlow } from "./DataFlowFallbackFlow";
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
  hintText: "Hover a node to trace · Click for technical breakdown",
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
  labels: Required<DataFlowDiagramLabels>;
}

function InteractiveDiagramCanvas({
  nodes,
  edges,
  labels,
}: InteractiveDiagramCanvasProps) {
  const { fitView } = useReactFlow();
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const handleSelectNode = useCallback((nodeId: string) => {
    setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId));
  }, []);

  const handleHoverNode = useCallback((nodeId: string | null) => {
    setHoveredNodeId(nodeId);
  }, []);

  const handleResetView = useCallback(() => {
    void fitView(FIT_VIEW_OPTIONS);
  }, [fitView]);

  const activeNodeId = hoveredNodeId ?? selectedNodeId;

  const highlightedEdgeIds = useMemo(
    () => getConnectedEdgeIds(edges, activeNodeId),
    [edges, activeNodeId],
  );

  const flowNodes = useMemo(
    () =>
      buildFlowNodes(
        nodes,
        selectedNodeId,
        hoveredNodeId,
        handleSelectNode,
        handleHoverNode,
      ),
    [nodes, selectedNodeId, hoveredNodeId, handleSelectNode, handleHoverNode],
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
    <div className={DATA_FLOW_DIAGRAM_STYLES.WRAPPER}>
      <div
        aria-label="Interactive data flow diagram"
        className={DATA_FLOW_DIAGRAM_STYLES.CANVAS_SHELL}
      >
        <div className={DATA_FLOW_DIAGRAM_STYLES.TOP_BAR}>
          <span className={DATA_FLOW_DIAGRAM_STYLES.HINT_PILL}>
            {labels.hintText}
          </span>

          <Button
            variant="outline"
            size="xs"
            leftIcon={<FiMaximize2 className="h-3 w-3" />}
            onClick={handleResetView}
            aria-label={labels.resetViewLabel}
            className="pointer-events-auto border-black/10 bg-white/90 shadow-xs backdrop-blur-sm dark:border-white/10 dark:bg-[#0F2820]/90 dark:text-foreground/90 dark:hover:border-[#5EE6B0]/50 dark:hover:text-[#5EE6B0]"
          >
            {labels.resetViewLabel}
          </Button>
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
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: true }}
          onPaneClick={() => setSelectedNodeId(null)}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1}
            color="rgba(94, 230, 176, 0.16)"
          />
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

  if (nodes.length === 0) {
    return <DataFlowFallbackFlow items={fallbackItems} />;
  }

  return (
    <ReactFlowProvider>
      <InteractiveDiagramCanvas
        nodes={nodes}
        edges={edges}
        labels={mergedLabels}
      />
    </ReactFlowProvider>
  );
}
