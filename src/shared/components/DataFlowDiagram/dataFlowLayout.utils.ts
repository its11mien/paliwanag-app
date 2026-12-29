import type {
  DataFlowEdgeItem,
  DataFlowGraph,
  DataFlowNodeItem,
  DataFlowNodeKind,
  DataFlowStepItem,
  DataFlowStory,
} from "@/lib/types/notes.types";

export const MIN_DATA_FLOW_NODES = 3;
export const MAX_DATA_FLOW_NODES = 14;

export type DataFlowLane = "Client" | "API" | "Queue / DB" | "Worker" | "External";

const LANE_ORDER: readonly DataFlowLane[] = [
  "Client",
  "API",
  "Queue / DB",
  "Worker",
  "External",
];

const KIND_TO_LANE: Record<DataFlowNodeKind, DataFlowLane> = {
  client: "Client",
  api: "API",
  database: "Queue / DB",
  queue: "Queue / DB",
  worker: "Worker",
  retry: "Worker",
  service: "External",
};

const COL_GAP = 350;
const ROW_GAP = 168;

export interface LayoutedDataFlow {
  readonly nodes: readonly DataFlowNodeItem[];
  readonly edges: readonly DataFlowEdgeItem[];
  readonly lanes: readonly DataFlowLane[];
  readonly collapsedCount: number;
}

export const getNodeLane = (kind?: DataFlowNodeKind): DataFlowLane =>
  kind ? KIND_TO_LANE[kind] : "API";

/**
 * Validates and auto-lays out a Data Flow graph.
 * - Returns null if fewer than 3 nodes or if no valid edges connect the nodes (caller falls back to step list).
 * - Collapses graphs over 14 nodes into 13 nodes + a "+N more" summary node.
 * - Assigns deterministic left-to-right topological ranks and lane rows with no hard-coded coordinates.
 */
export const validateAndLayoutDataFlow = (
  rawNodes: readonly DataFlowNodeItem[],
  rawEdges: readonly DataFlowEdgeItem[],
): LayoutedDataFlow | null => {
  if (rawNodes.length < MIN_DATA_FLOW_NODES) {
    return null;
  }

  let workingNodes: DataFlowNodeItem[] = rawNodes.map((node) => ({ ...node }));
  let collapsedCount = 0;
  const collapsedIds = new Set<string>();

  if (workingNodes.length > MAX_DATA_FLOW_NODES) {
    const kept = workingNodes.slice(0, MAX_DATA_FLOW_NODES - 1);
    const extras = workingNodes.slice(MAX_DATA_FLOW_NODES - 1);
    collapsedCount = extras.length;
    extras.forEach((node) => collapsedIds.add(node.id));

    kept.push({
      id: "__collapsed_more__",
      title: `+${collapsedCount} more`,
      subtitle: "Collapsed stages",
      kind: "service",
      summary: `${collapsedCount} additional nodes collapsed to keep the diagram readable.`,
      explanation: `Includes: ${extras.map((n) => n.title).join(", ")}.`,
      interviewTakeaway:
        "Large architectures are best explained in layers before drilling into individual services.",
      tag: "inferred",
    });

    workingNodes = kept;
  }

  const nodeIdSet = new Set(workingNodes.map((node) => node.id));
  const seenEdges = new Set<string>();
  const validEdges: DataFlowEdgeItem[] = [];

  for (const edge of rawEdges) {
    const source = collapsedIds.has(edge.source)
      ? "__collapsed_more__"
      : edge.source;
    const target = collapsedIds.has(edge.target)
      ? "__collapsed_more__"
      : edge.target;

    if (
      source === target ||
      !nodeIdSet.has(source) ||
      !nodeIdSet.has(target)
    ) {
      continue;
    }

    const dedupeKey = `${source}->${target}`;
    if (seenEdges.has(dedupeKey)) {
      continue;
    }
    seenEdges.add(dedupeKey);

    validEdges.push({
      ...edge,
      source,
      target,
    });
  }

  if (validEdges.length === 0) {
    return null;
  }

  // Compute topological column rank via BFS from nodes with in-degree 0
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();
  for (const node of workingNodes) {
    inDegree.set(node.id, 0);
    adjacency.set(node.id, []);
  }
  for (const edge of validEdges) {
    adjacency.get(edge.source)?.push(edge.target);
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
  }

  const rankById = new Map<string, number>();
  const queue: string[] = [];
  for (const node of workingNodes) {
    if ((inDegree.get(node.id) ?? 0) === 0) {
      rankById.set(node.id, 0);
      queue.push(node.id);
    }
  }
  if (queue.length === 0) {
    // Cycle fallback: start at first node
    rankById.set(workingNodes[0].id, 0);
    queue.push(workingNodes[0].id);
  }

  let head = 0;
  while (head < queue.length) {
    const current = queue[head++];
    const currentRank = rankById.get(current) ?? 0;
    for (const next of adjacency.get(current) ?? []) {
      const nextRank = currentRank + 1;
      if (!rankById.has(next) || (rankById.get(next) ?? 0) < nextRank) {
        if (nextRank <= workingNodes.length) {
          rankById.set(next, nextRank);
          queue.push(next);
        }
      }
    }
  }

  // Assign any remaining unreached nodes sequentially
  let fallbackRank = 0;
  for (const node of workingNodes) {
    if (!rankById.has(node.id)) {
      rankById.set(node.id, fallbackRank++);
    }
  }

  // Group nodes by column rank and lane to avoid vertical overlap
  const activeLaneSet = new Set<DataFlowLane>();
  workingNodes.forEach((node) => activeLaneSet.add(getNodeLane(node.kind)));
  const lanes = LANE_ORDER.filter((lane) => activeLaneSet.has(lane));

  const slotOccupancy = new Map<string, number>();
  const positionedNodes = workingNodes.map((node) => {
    const rank = rankById.get(node.id) ?? 0;
    const lane = getNodeLane(node.kind);
    const laneIndex = Math.max(0, lanes.indexOf(lane));
    const slotKey = `${rank}:${laneIndex}`;
    const offsetInSlot = slotOccupancy.get(slotKey) ?? 0;
    slotOccupancy.set(slotKey, offsetInSlot + 1);

    return {
      ...node,
      position: {
        x: rank * COL_GAP + 32,
        y: (laneIndex + offsetInSlot * 0.85) * ROW_GAP + 36,
      },
    };
  });

  return {
    nodes: positionedNodes,
    edges: validEdges,
    lanes,
    collapsedCount,
  };
};

/**
 * Returns nodes ordered by their topological left-to-right column rank
 * (and lane row within the same rank) so numbered narration steps always
 * match the diagram's arrow progression.
 */
export const sortDataFlowNodesTopologically = (
  rawNodes: readonly DataFlowNodeItem[],
  rawEdges: readonly DataFlowEdgeItem[],
): readonly DataFlowNodeItem[] => {
  const layouted = validateAndLayoutDataFlow(rawNodes, rawEdges);
  if (!layouted) {
    return rawNodes;
  }

  return [...layouted.nodes]
    .filter((node) => node.id !== "__collapsed_more__")
    .sort((a, b) => {
      const dx = (a.position?.x ?? 0) - (b.position?.x ?? 0);
      if (dx !== 0) {
        return dx;
      }
      return (a.position?.y ?? 0) - (b.position?.y ?? 0);
    });
};

export const exportGraphAsMermaid = (
  nodes: readonly DataFlowNodeItem[],
  edges: readonly DataFlowEdgeItem[],
): string => {
  const safeId = (id: string): string => id.replace(/[^a-zA-Z0-9_]/g, "_");
  const lines: string[] = ["flowchart LR"];
  for (const node of nodes) {
    const label = node.title.replace(/"/g, "'");
    lines.push(`  ${safeId(node.id)}["${label}"]`);
  }
  for (const edge of edges) {
    const edgeLabel = edge.label ? `|${edge.label.replace(/\|/g, "/")}|` : "";
    lines.push(
      `  ${safeId(edge.source)} -->${edgeLabel} ${safeId(edge.target)}`,
    );
  }
  return lines.join("\n");
};

export interface NormalizedDataFlowStep {
  readonly title: string;
  readonly plain: string;
  readonly technical: string;
  readonly nodeId: string;
  readonly edgeId?: string;
  readonly dataIn?: Record<string, unknown>;
  readonly dataOut?: Record<string, unknown>;
  readonly changed: readonly string[];
  readonly file?: string;
  readonly lines?: string;
  readonly failure?: string;
}

export interface NormalizedDataFlowStory {
  readonly id: string;
  readonly title: string;
  readonly trigger: string;
  readonly outcome: string;
  readonly nodes: readonly DataFlowNodeItem[];
  readonly edges: readonly DataFlowEdgeItem[];
  readonly steps: readonly NormalizedDataFlowStep[];
}

const normalizeStepsForStory = (
  nodes: readonly DataFlowNodeItem[],
  rawSteps?: readonly DataFlowStepItem[],
): readonly NormalizedDataFlowStep[] => {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  if (rawSteps && rawSteps.length > 0) {
    const valid = rawSteps
      .filter((step) => nodeMap.has(step.node))
      .map((step) => {
        const node = nodeMap.get(step.node);
        const technical =
          step.technical?.trim() || node?.explanation || node?.summary || "";
        const plain =
          step.plain?.trim() ||
          node?.summary ||
          technical.split(/(?<=[.!?])\s+/)[0] ||
          step.title;

        return {
          title: step.title.trim() || node?.title || step.node,
          plain,
          technical,
          nodeId: step.node,
          ...(step.edge ? { edgeId: step.edge } : {}),
          ...(step.dataIn ? { dataIn: step.dataIn } : {}),
          ...(step.dataOut ? { dataOut: step.dataOut } : {}),
          changed: step.changed ?? [],
          file: step.file ?? node?.fileRef,
          ...(step.lines ? { lines: step.lines } : {}),
          ...(step.failure ? { failure: step.failure } : {}),
        };
      });

    if (valid.length > 0) {
      return valid;
    }
  }

  return nodes.map((node) => ({
    title: node.title,
    plain: node.summary,
    technical: node.explanation || node.summary,
    nodeId: node.id,
    changed: [],
    file: node.fileRef,
  }));
};

/**
 * Normalizes either multi-flow `flows[]` or legacy `{ nodes, edges }` into
 * 1..4 validated story flows with graceful fallbacks for missing fields.
 */
export const normalizeDataFlowStories = (
  graph?: DataFlowGraph,
  fallbackNodes: readonly DataFlowNodeItem[] = [],
  fallbackEdges: readonly DataFlowEdgeItem[] = [],
): readonly NormalizedDataFlowStory[] => {
  const rawFlows: readonly DataFlowStory[] =
    graph?.flows && graph.flows.length > 0
      ? graph.flows.slice(0, 4)
      : (graph?.nodes?.length ?? fallbackNodes.length) > 0
        ? [
            {
              id: "main-flow",
              title: "End-to-end request flow",
              trigger: `Starts at ${(graph?.nodes ?? fallbackNodes)[0]?.title ?? "entry"}`,
              outcome: `Ends at ${(graph?.nodes ?? fallbackNodes)[(graph?.nodes ?? fallbackNodes).length - 1]?.title ?? "completion"}`,
              nodes: graph?.nodes ?? fallbackNodes,
              edges: graph?.edges ?? fallbackEdges,
            },
          ]
        : [];

  return rawFlows.map((flow, idx) => ({
    id: flow.id || `flow-${idx + 1}`,
    title: flow.title || `Flow ${idx + 1}`,
    trigger:
      flow.trigger?.trim() ||
      `Starts at ${flow.nodes[0]?.title ?? "entry point"}`,
    outcome:
      flow.outcome?.trim() ||
      `Ends at ${flow.nodes[flow.nodes.length - 1]?.title ?? "final step"}`,
    nodes: flow.nodes,
    edges: flow.edges,
    steps: normalizeStepsForStory(flow.nodes, flow.steps),
  }));
};
