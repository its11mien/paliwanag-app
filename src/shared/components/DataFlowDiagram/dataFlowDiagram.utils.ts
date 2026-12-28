import { MarkerType } from "@xyflow/react";
import type { Edge, Node } from "@xyflow/react";
import type {
  DataFlowEdgeItem,
  DataFlowNodeItem,
} from "@/lib/types/notes.types";
import { DATA_FLOW_EDGE_COLORS } from "./dataFlowDiagram.styles";

export interface DataFlowCustomNodeData extends Record<string, unknown> {
  readonly item: DataFlowNodeItem;
  readonly isSelected: boolean;
  readonly isHovered: boolean;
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

export const buildFlowNodes = (
  items: readonly DataFlowNodeItem[],
  selectedNodeId: string | null,
  hoveredNodeId: string | null,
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
      isSelected: selectedNodeId === item.id,
      isHovered: hoveredNodeId === item.id,
      onSelect,
      onHover,
    },
  }));

export const buildFlowEdges = (
  items: readonly DataFlowEdgeItem[],
  highlightedEdgeIds: Set<string>,
): Edge[] =>
  items.map((edge) => {
    const isHighlighted = highlightedEdgeIds.has(edge.id);
    const stroke = isHighlighted
      ? DATA_FLOW_EDGE_COLORS.STROKE_HIGHLIGHTED
      : DATA_FLOW_EDGE_COLORS.STROKE_DEFAULT;

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.label,
      type: "smoothstep",
      animated: isHighlighted || Boolean(edge.animated),
      zIndex: isHighlighted ? 10 : 0,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: stroke,
        width: 18,
        height: 18,
      },
      style: {
        stroke,
        strokeWidth: isHighlighted ? 2.5 : 1.75,
        transition: "stroke 150ms ease, stroke-width 150ms ease",
      },
      labelStyle: {
        fill: isHighlighted
          ? DATA_FLOW_EDGE_COLORS.LABEL_TEXT_HIGHLIGHTED
          : DATA_FLOW_EDGE_COLORS.LABEL_TEXT_DEFAULT,
        fontSize: 11,
        fontWeight: 600,
        fontFamily: "var(--font-mono), ui-monospace, monospace",
      },
      labelBgStyle: {
        fill: isHighlighted
          ? DATA_FLOW_EDGE_COLORS.LABEL_BG_HIGHLIGHTED
          : DATA_FLOW_EDGE_COLORS.LABEL_BG_DEFAULT,
        fillOpacity: 0.94,
        stroke: isHighlighted
          ? DATA_FLOW_EDGE_COLORS.STROKE_HIGHLIGHTED
          : "rgba(94, 230, 176, 0.25)",
        strokeWidth: 1,
      },
      labelBgPadding: [6, 3],
      labelBgBorderRadius: 6,
    };
  });

export const stripLeadingStepPrefix = (title: string): string =>
  title.replace(/^\d+\.\s*/, "").trim();
