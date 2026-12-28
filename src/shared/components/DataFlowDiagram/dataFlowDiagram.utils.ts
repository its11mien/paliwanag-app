import { MarkerType } from "@xyflow/react";
import type { Edge, Node } from "@xyflow/react";
import type {
  DataFlowEdgeItem,
  DataFlowNodeItem,
} from "@/lib/types/notes.types";
import { DATA_FLOW_EDGE_COLORS } from "./dataFlowDiagram.styles";
import type { DataFlowInteractionStore } from "./dataFlowStore";

export interface DataFlowCustomNodeData extends Record<string, unknown> {
  readonly item: DataFlowNodeItem;
  readonly stepNumber?: number;
  readonly store: DataFlowInteractionStore;
  readonly isSelected?: boolean;
  readonly isHovered?: boolean;
  readonly onSelect: (nodeId: string) => void;
  readonly onHover: (nodeId: string | null) => void;
}

export type DataFlowFlowNode = Node<DataFlowCustomNodeData, "dataFlowNode">;

const DEFAULT_NODE_X_GAP = 270;
const DEFAULT_NODE_Y = 48;

export const getConnectedEdgeIds = (
  edges: readonly DataFlowEdgeItem[],
  activeNodeId: string | null,
): Set<string> => {
  if (!activeNodeId) {
    return new Set();
  }

  return new Set(
    edges
      .filter(
        (edge) => edge.source === activeNodeId || edge.target === activeNodeId,
      )
      .map((edge) => edge.id),
  );
};

export const buildStableFlowNodes = (
  items: readonly DataFlowNodeItem[],
  store: DataFlowInteractionStore,
  onSelect: (nodeId: string) => void,
  onHover: (nodeId: string | null) => void,
): DataFlowFlowNode[] =>
  items.map((item, index) => ({
    id: item.id,
    type: "dataFlowNode",
    position: item.position ?? {
      x: index * DEFAULT_NODE_X_GAP,
      y: DEFAULT_NODE_Y,
    },
    draggable: false,
    selectable: true,
    data: {
      item,
      stepNumber: index + 1,
      store,
      onSelect,
      onHover,
    },
  }));

/**
 * Legacy helper kept for backward compatibility with unit tests.
 */
export const buildFlowNodes = (
  items: readonly DataFlowNodeItem[],
  selectedNodeId: string | null,
  hoveredNodeId: string | null,
  onSelect: (nodeId: string) => void,
  onHover: (nodeId: string | null) => void,
  store?: DataFlowInteractionStore,
): DataFlowFlowNode[] =>
  items.map((item, index) => ({
    id: item.id,
    type: "dataFlowNode",
    position: item.position ?? {
      x: index * DEFAULT_NODE_X_GAP,
      y: DEFAULT_NODE_Y,
    },
    draggable: false,
    selectable: true,
    data: {
      item,
      stepNumber: index + 1,
      store: store as DataFlowInteractionStore,
      isSelected: selectedNodeId === item.id,
      isHovered: hoveredNodeId === item.id,
      onSelect,
      onHover,
    },
  }));

export const buildFlowEdges = (
  items: readonly DataFlowEdgeItem[],
  highlightedEdgeIds: Set<string> = new Set(),
): Edge[] =>
  items.map((edge, idx) => {
    const isHighlighted = highlightedEdgeIds.has(edge.id);
    const isFailure = /retry|dlq|fail|error/i.test(edge.label ?? "");
    const stroke = isHighlighted
      ? DATA_FLOW_EDGE_COLORS.STROKE_HIGHLIGHTED
      : isFailure
        ? "#9A5B00"
        : DATA_FLOW_EDGE_COLORS.STROKE_DEFAULT;

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.label ? `${idx + 1} · ${edge.label}` : undefined,
      type: "smoothstep",
      animated: isHighlighted || Boolean(edge.animated),
      zIndex: isHighlighted ? 20 : 10,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: stroke,
        width: 18,
        height: 18,
      },
      style: {
        stroke,
        strokeWidth: isHighlighted ? 2.5 : 1.75,
        strokeDasharray: isFailure ? "6 4" : undefined,
      },
      labelStyle: {
        fill: isHighlighted
          ? "#ffffff"
          : "var(--color-foreground, #14201A)",
        fontSize: 12,
        fontWeight: 600,
        fontFamily: "var(--font-mono), ui-monospace, monospace",
      },
      labelBgStyle: {
        fill: isHighlighted
          ? DATA_FLOW_EDGE_COLORS.LABEL_BG_HIGHLIGHTED
          : "var(--color-surface, #FBFAF6)",
        fillOpacity: 1,
        stroke: isHighlighted
          ? DATA_FLOW_EDGE_COLORS.STROKE_HIGHLIGHTED
          : "var(--color-line, rgba(20, 32, 26, 0.22))",
        strokeWidth: 1,
      },
      labelBgPadding: [10, 5],
      labelBgBorderRadius: 6,
    };
  });

export const stripLeadingStepPrefix = (title: string): string =>
  title.replace(/^\d+\.\s*/, "").trim();
