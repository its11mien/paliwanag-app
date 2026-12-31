import { MarkerType } from "@xyflow/react";
import type { Edge, Node } from "@xyflow/react";
import type {
  DataFlowEdgeItem,
  DataFlowNodeItem,
} from "@/lib/types/notes.types";
import { DATA_FLOW_EDGE_COLORS } from "./dataFlowDiagram.styles";
import type { EdgePillPlacement } from "./dataFlowLayout.utils";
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
  edgePills: readonly EdgePillPlacement[] = [],
): Edge[] => {
  const pillByEdgeId = new Map(edgePills.map((pill) => [pill.edgeId, pill]));

  return items.map((edge, idx) => {
    const isHighlighted = highlightedEdgeIds.has(edge.id);
    const labelText = edge.label ?? "";
    const isHardError = /429|blocked|secret|unauthorized|forbidden/i.test(
      labelText,
    );
    const isRetry =
      !isHardError && /retry|dlq|fail|fallback|error/i.test(labelText);
    const failureKind = isHardError
      ? "error"
      : isRetry
        ? "retry"
        : undefined;
    const errorTag = isHardError
      ? /429/.test(labelText)
        ? "429"
        : "Blocked"
      : undefined;

    const stroke = isHardError
      ? DATA_FLOW_EDGE_COLORS.STROKE_ERROR
      : isRetry
        ? DATA_FLOW_EDGE_COLORS.STROKE_RETRY
        : isHighlighted
          ? DATA_FLOW_EDGE_COLORS.STROKE_HIGHLIGHTED
          : DATA_FLOW_EDGE_COLORS.STROKE_DEFAULT;

    const pill = pillByEdgeId.get(edge.id);

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: "numbered",
      animated: isHighlighted || Boolean(edge.animated),
      zIndex: isHighlighted ? 20 : 10,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: stroke,
        width: 16,
        height: 16,
      },
      style: {
        stroke,
        strokeWidth: isHighlighted ? 2.25 : 1.5,
        strokeDasharray: failureKind ? "6 4" : undefined,
      },
      data: {
        stepNumber: idx + 1,
        fullLabel: labelText || undefined,
        isActive: isHighlighted,
        failureKind,
        errorTag,
        pillOffsetX: pill?.dx ?? 0,
        pillOffsetY: pill?.dy ?? 0,
      },
    };
  });
};

export const stripLeadingStepPrefix = (title: string): string =>
  title.replace(/^\d+\.\s*/, "").trim();
