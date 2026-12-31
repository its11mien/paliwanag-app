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
export const DATA_FLOW_NODE_WIDTH = 224;
export const DATA_FLOW_NODE_HEIGHT = 72;
export const DATA_FLOW_PILL_SIZE = 22;

export type DataFlowLane =
  | "Browser UI"
  | "API"
  | "Postgres"
  | "Datastore"
  | "Worker"
  | "External API";

const LANE_ORDER: readonly DataFlowLane[] = [
  "Browser UI",
  "API",
  "Postgres",
  "Datastore",
  "Worker",
  "External API",
];

const COL_GAP = 290;
const ROW_GAP = 104;
const LANE_HEADER_HEIGHT = 44;
const LANE_PADDING_Y = 28;
const LANE_GAP = 24;
const CANVAS_PAD_X = 48;
const CANVAS_PAD_Y = 32;

export interface BoundingBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface EdgePillPlacement {
  readonly edgeId: string;
  readonly stepNumber: number;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
}

export interface SwimlaneBand {
  readonly lane: DataFlowLane;
  readonly y: number;
  readonly height: number;
}

export interface LayoutedDataFlow {
  readonly nodes: readonly DataFlowNodeItem[];
  readonly edges: readonly DataFlowEdgeItem[];
  readonly lanes: readonly DataFlowLane[];
  readonly laneBands: readonly SwimlaneBand[];
  readonly edgePills: readonly EdgePillPlacement[];
  readonly collapsedCount: number;
}

export const getNodeLane = (
  kind?: DataFlowNodeKind,
  node?: Pick<DataFlowNodeItem, "title" | "subtitle">,
): DataFlowLane => {
  if (kind === "client") {
    return "Browser UI";
  }
  if (kind === "api") {
    return "API";
  }
  if (kind === "database" || kind === "queue") {
    const label = `${node?.title ?? ""} ${node?.subtitle ?? ""}`.toLowerCase();
    return label.includes("postgres") || label.includes("sql")
      ? "Postgres"
      : "Datastore";
  }
  if (kind === "worker" || kind === "retry") {
    return "Worker";
  }
  if (kind === "service") {
    return "External API";
  }
  return "API";
};

export interface JobLifecycleSummary {
  readonly happyStates: readonly string[];
  readonly retryTarget?: string;
  readonly terminalFailure?: string;
}

const KNOWN_STATUS_ORDER = [
  "pending",
  "queued",
  "processing",
  "running",
  "completed",
  "done",
  "failed",
  "dead",
] as const;

/**
 * Extracts a job/state lifecycle strip only when status values actually appear
 * in the flow steps or node descriptions.
 */
export const extractJobLifecycle = (
  nodes: readonly DataFlowNodeItem[],
  steps: readonly NormalizedDataFlowStep[],
): JobLifecycleSummary | null => {
  const found = new Set<string>();

  for (const step of steps) {
    for (const obj of [step.dataIn, step.dataOut]) {
      if (obj && typeof obj.status === "string" && obj.status.trim()) {
        found.add(obj.status.trim().toLowerCase());
      }
    }
  }

  const combinedText = [
    ...nodes.map((n) => `${n.summary} ${n.explanation} ${n.codeSnippet ?? ""}`),
    ...steps.map((s) => `${s.plain} ${s.technical}`),
  ]
    .join(" ")
    .toLowerCase();

  for (const status of KNOWN_STATUS_ORDER) {
    if (
      new RegExp(`['"\`]${status}['"\`]|status\\s*=\\s*['"]${status}['"]`, "i").test(
        combinedText,
      )
    ) {
      found.add(status);
    }
  }

  if (found.size < 2) {
    return null;
  }

  const happyStates: string[] = [];
  if (found.has("pending")) happyStates.push("pending");
  else if (found.has("queued")) happyStates.push("queued");

  if (found.has("processing")) happyStates.push("processing");
  else if (found.has("running")) happyStates.push("running");

  if (found.has("completed")) happyStates.push("completed");
  else if (found.has("done")) happyStates.push("done");
  else if (happyStates.includes("processing")) happyStates.push("completed");

  const retryTarget =
    happyStates[0] && /retry|backoff|reschedule/i.test(combinedText)
      ? happyStates[0]
      : undefined;
  const terminalFailure = found.has("dead")
    ? "dead"
    : found.has("failed")
      ? "failed"
      : undefined;

  return happyStates.length >= 2
    ? { happyStates, retryTarget, terminalFailure }
    : null;
};

export const boxesOverlap = (
  a: BoundingBox,
  b: BoundingBox,
  margin = 0,
): boolean =>
  a.x - margin < b.x + b.width &&
  a.x + a.width + margin > b.x &&
  a.y - margin < b.y + b.height &&
  a.y + a.height + margin > b.y;

export const computeEdgePillPlacements = (
  nodes: readonly DataFlowNodeItem[],
  edges: readonly DataFlowEdgeItem[],
): readonly EdgePillPlacement[] => {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const nodeBoxes: BoundingBox[] = nodes.map((node) => ({
    x: node.position?.x ?? 0,
    y: node.position?.y ?? 0,
    width: DATA_FLOW_NODE_WIDTH,
    height: DATA_FLOW_NODE_HEIGHT,
  }));

  const placedPillBoxes: BoundingBox[] = [];
  const placements: EdgePillPlacement[] = [];

  const candidateOffsets: readonly (readonly [number, number])[] = [
    [0, 0],
    [0, -28],
    [0, 28],
    [0, -56],
    [0, 56],
    [-30, -28],
    [30, 28],
    [-30, 28],
    [30, -28],
    [0, -84],
    [0, 84],
    [-60, 0],
    [60, 0],
  ];

  edges.forEach((edge, index) => {
    const sourceNode = nodeById.get(edge.source);
    const targetNode = nodeById.get(edge.target);
    const sx = (sourceNode?.position?.x ?? 0) + DATA_FLOW_NODE_WIDTH;
    const sy = (sourceNode?.position?.y ?? 0) + DATA_FLOW_NODE_HEIGHT / 2;
    const tx = targetNode?.position?.x ?? 0;
    const ty = (targetNode?.position?.y ?? 0) + DATA_FLOW_NODE_HEIGHT / 2;

    const midX = (sx + tx) / 2;
    const midY = (sy + ty) / 2;

    let chosenDx = 0;
    let chosenDy = 0;
    let foundClear = false;

    for (const [dx, dy] of candidateOffsets) {
      const box: BoundingBox = {
        x: midX + dx - DATA_FLOW_PILL_SIZE / 2,
        y: midY + dy - DATA_FLOW_PILL_SIZE / 2,
        width: DATA_FLOW_PILL_SIZE,
        height: DATA_FLOW_PILL_SIZE,
      };

      const hitsNode = nodeBoxes.some((nb) => boxesOverlap(box, nb, 8));
      const hitsPill = placedPillBoxes.some((pb) => boxesOverlap(box, pb, 6));
      if (!hitsNode && !hitsPill) {
        chosenDx = dx;
        chosenDy = dy;
        foundClear = true;
        break;
      }
    }

    if (!foundClear) {
      // Deterministic vertical fallback below any stack
      chosenDy = -96 - index * 28;
    }

    const finalX = midX + chosenDx;
    const finalY = midY + chosenDy;
    placedPillBoxes.push({
      x: finalX - DATA_FLOW_PILL_SIZE / 2,
      y: finalY - DATA_FLOW_PILL_SIZE / 2,
      width: DATA_FLOW_PILL_SIZE,
      height: DATA_FLOW_PILL_SIZE,
    });

    placements.push({
      edgeId: edge.id,
      stepNumber: index + 1,
      x: finalX,
      y: finalY,
      dx: chosenDx,
      dy: chosenDy,
    });
  });

  return placements;
};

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

  // Group nodes by column rank and derived lane to guarantee zero node-to-node overlaps
  const activeLaneSet = new Set<DataFlowLane>();
  workingNodes.forEach((node) => activeLaneSet.add(getNodeLane(node.kind, node)));
  const lanes = LANE_ORDER.filter((lane) => activeLaneSet.has(lane));

  // Count maximum stacked rows per lane so each lane band gets an exact non-overlapping height
  const slotCounts = new Map<string, number>();
  const maxRowsPerLane = new Map<DataFlowLane, number>();
  for (const lane of lanes) {
    maxRowsPerLane.set(lane, 1);
  }
  for (const node of workingNodes) {
    const rank = rankById.get(node.id) ?? 0;
    const lane = getNodeLane(node.kind, node);
    const key = `${lane}:${rank}`;
    const nextCount = (slotCounts.get(key) ?? 0) + 1;
    slotCounts.set(key, nextCount);
    if (nextCount > (maxRowsPerLane.get(lane) ?? 1)) {
      maxRowsPerLane.set(lane, nextCount);
    }
  }

  const laneBands: SwimlaneBand[] = [];
  const laneTopByLane = new Map<DataFlowLane, number>();
  let cursorY = CANVAS_PAD_Y;
  for (const lane of lanes) {
    const rowCount = maxRowsPerLane.get(lane) ?? 1;
    const bandHeight =
      LANE_HEADER_HEIGHT +
      LANE_PADDING_Y * 2 +
      (rowCount - 1) * ROW_GAP +
      DATA_FLOW_NODE_HEIGHT;
    laneBands.push({ lane, y: cursorY, height: bandHeight });
    laneTopByLane.set(lane, cursorY + LANE_HEADER_HEIGHT + LANE_PADDING_Y);
    cursorY += bandHeight + LANE_GAP;
  }

  const slotOccupancy = new Map<string, number>();
  const positionedNodes = workingNodes.map((node) => {
    const rank = rankById.get(node.id) ?? 0;
    const lane = getNodeLane(node.kind, node);
    const slotKey = `${lane}:${rank}`;
    const offsetInSlot = slotOccupancy.get(slotKey) ?? 0;
    slotOccupancy.set(slotKey, offsetInSlot + 1);

    return {
      ...node,
      position: {
        x: rank * COL_GAP + CANVAS_PAD_X,
        y: (laneTopByLane.get(lane) ?? CANVAS_PAD_Y) + offsetInSlot * ROW_GAP,
      },
    };
  });

  const edgePills = computeEdgePillPlacements(positionedNodes, validEdges);

  return {
    nodes: positionedNodes,
    edges: validEdges,
    lanes,
    laneBands,
    edgePills,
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
