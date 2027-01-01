import type {
  ExplorerEdge,
  ExplorerEdgeKind,
  ExplorerGroup,
  ExplorerIconKey,
  ExplorerNode,
  ExplorerPillPlacement,
  ExplorerPoint,
  ExplorerTone,
} from "./explorer.types";

export const EXPLORER_NODE_WIDTH = 220;
export const EXPLORER_NODE_HEIGHT = 72;
export const EXPLORER_PILL_SIZE = 22;
export const EXPLORER_MIN_EDGE_LENGTH = 96;

const COL_GAP = 324; // 324 - 220 = 104px horizontal gap (>= 96px min edge length)
const ROW_GAP = 96; // 72px node + 24px vertical breathing room
const LANE_HEADER_H = 36;
const LANE_PAD_X = 28;
const LANE_PAD_TOP = 16;
const LANE_PAD_BOTTOM = 20;
const LANE_GAP_Y = 26;
const CANVAS_ORIGIN_X = 32;
const CANVAS_ORIGIN_Y = 32;
const CHANNEL_SPACING = 22;

export interface BoxRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RawLayoutNode {
  readonly id: string;
  readonly title: string;
  readonly titlePrefix?: string;
  readonly subtitle?: string;
  readonly groupId: string;
  readonly groupLabel: string;
  readonly groupTone: ExplorerTone;
  readonly groupIconKey: ExplorerIconKey;
  readonly stepNumber?: number;
  readonly iconKey?: ExplorerIconKey;
  readonly roleTag?: string;
  readonly fanInCount?: number;
  readonly rankBadge?: number;
  readonly nodeState?: "found_in_code" | "inferred" | "external" | "not_scanned";
  readonly isEntry?: boolean;
  readonly isCycle?: boolean;
  readonly isUnscanned?: boolean;
  readonly filePath?: string;
}

export interface RawLayoutEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly kind: ExplorerEdgeKind;
  readonly stepNumber?: number;
  readonly label?: string;
  readonly errorTag?: string;
  readonly isCycle?: boolean;
  readonly isInferred?: boolean;
  readonly alwaysShowVerb?: boolean;
}

export interface Segment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export const rectsOverlap = (a: BoxRect, b: BoxRect, margin = 0): boolean =>
  a.x - margin < b.x + b.width &&
  a.x + a.width + margin > b.x &&
  a.y - margin < b.y + b.height &&
  a.y + a.height + margin > b.y;

export const isRectInside = (inner: BoxRect, outer: BoxRect): boolean =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height;

export const getPolylineSegments = (
  points: readonly ExplorerPoint[],
): Segment[] => {
  const segs: Segment[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 0.5) {
      segs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }
  }
  return segs;
};

/**
 * Computes the collinear overlap length between two axis-aligned segments.
 * Returns 0 if they are not collinear or do not overlap.
 */
export const computeCollinearOverlapLength = (
  a: Segment,
  b: Segment,
  tolerance = 2,
): number => {
  const aHoriz = Math.abs(a.y1 - a.y2) <= tolerance;
  const bHoriz = Math.abs(b.y1 - b.y2) <= tolerance;
  if (aHoriz && bHoriz && Math.abs(a.y1 - b.y1) <= tolerance) {
    const aMin = Math.min(a.x1, a.x2);
    const aMax = Math.max(a.x1, a.x2);
    const bMin = Math.min(b.x1, b.x2);
    const bMax = Math.max(b.x1, b.x2);
    return Math.max(0, Math.min(aMax, bMax) - Math.max(aMin, bMin));
  }

  const aVert = Math.abs(a.x1 - a.x2) <= tolerance;
  const bVert = Math.abs(b.x1 - b.x2) <= tolerance;
  if (aVert && bVert && Math.abs(a.x1 - b.x1) <= tolerance) {
    const aMin = Math.min(a.y1, a.y2);
    const aMax = Math.max(a.y1, a.y2);
    const bMin = Math.min(b.y1, b.y2);
    const bMax = Math.max(b.y1, b.y2);
    return Math.max(0, Math.min(aMax, bMax) - Math.max(aMin, bMin));
  }

  return 0;
};

export const getPolylineLength = (points: readonly ExplorerPoint[]): number => {
  let total = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    total += Math.hypot(
      points[i + 1].x - points[i].x,
      points[i + 1].y - points[i].y,
    );
  }
  return total;
};

const getPolylineMidpoint = (
  points: readonly ExplorerPoint[],
): ExplorerPoint => {
  const total = getPolylineLength(points);
  if (total <= 0 || points.length === 0) {
    return { x: 0, y: 0 };
  }
  let target = total / 2;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (target <= segLen && segLen > 0) {
      const t = target / segLen;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
    }
    target -= segLen;
  }
  return points[points.length - 1];
};

const getHandlePoint = (
  node: ExplorerNode,
  side: "top" | "right" | "bottom" | "left",
  portOffset = 0,
): ExplorerPoint => {
  const clampX = Math.max(-node.width * 0.3, Math.min(node.width * 0.3, portOffset));
  const clampY = Math.max(-node.height * 0.25, Math.min(node.height * 0.25, portOffset));
  if (side === "right") {
    return { x: node.x + node.width, y: node.y + node.height / 2 + clampY };
  }
  if (side === "left") {
    return { x: node.x, y: node.y + node.height / 2 + clampY };
  }
  if (side === "bottom") {
    return { x: node.x + node.width / 2 + clampX, y: node.y + node.height };
  }
  return { x: node.x + node.width / 2 + clampX, y: node.y };
};

/**
 * Deterministic canvas layout engine:
 * 1. Computes topological column ranks across nodes.
 * 2. Places every node inside its own canvas lane band (`ExplorerGroup`), sizing
 *    every lane strictly from its member nodes + padding so every node bounding box
 *    is guaranteed to be inside its lane bounding box.
 * 3. Routes every edge orthogonally with per-edge channel offsets so no two edges
 *    share a collinear segment longer than 12px.
 * 4. Places numbered pills without overlapping nodes, arrowheads, or other pills.
 */
export const layoutExplorerGraph = (
  rawNodes: readonly RawLayoutNode[],
  rawEdges: readonly RawLayoutEdge[],
  groupOrder?: readonly string[],
): {
  readonly nodes: readonly ExplorerNode[];
  readonly edges: readonly ExplorerEdge[];
  readonly groups: readonly ExplorerGroup[];
} => {
  if (rawNodes.length === 0) {
    return { nodes: [], edges: [], groups: [] };
  }

  const nodeIdSet = new Set(rawNodes.map((n) => n.id));
  const validEdges = rawEdges.filter(
    (e) =>
      e.source !== e.target &&
      nodeIdSet.has(e.source) &&
      nodeIdSet.has(e.target),
  );

  // Topological column rank (BFS from in-degree 0)
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  for (const n of rawNodes) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }
  for (const e of validEdges) {
    adj.get(e.source)?.push(e.target);
    inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1);
  }

  const rankById = new Map<string, number>();
  const queue: string[] = [];
  for (const n of rawNodes) {
    if ((inDegree.get(n.id) ?? 0) === 0) {
      rankById.set(n.id, 0);
      queue.push(n.id);
    }
  }
  if (queue.length === 0) {
    rankById.set(rawNodes[0].id, 0);
    queue.push(rawNodes[0].id);
  }

  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    const uRank = rankById.get(u) ?? 0;
    for (const v of adj.get(u) ?? []) {
      const nextRank = uRank + 1;
      if (nextRank <= rawNodes.length && (rankById.get(v) ?? -1) < nextRank) {
        rankById.set(v, nextRank);
        queue.push(v);
      }
    }
  }

  let fallbackRank = 0;
  for (const n of rawNodes) {
    if (!rankById.has(n.id)) {
      rankById.set(n.id, fallbackRank % Math.max(2, Math.ceil(Math.sqrt(rawNodes.length))));
      fallbackRank += 1;
    }
  }

  // Cap columns for wide graphs so horizontal aspect stays readable
  const maxCols = Math.max(4, Math.min(7, rawNodes.length));
  for (const n of rawNodes) {
    const r = rankById.get(n.id) ?? 0;
    if (r >= maxCols) {
      rankById.set(n.id, r % maxCols);
    }
  }

  // Determine active lane order
  const groupMetaById = new Map<
    string,
    { label: string; tone: ExplorerTone; iconKey: ExplorerIconKey }
  >();
  const discoveredGroupIds: string[] = [];
  for (const n of rawNodes) {
    if (!groupMetaById.has(n.groupId)) {
      groupMetaById.set(n.groupId, {
        label: n.groupLabel,
        tone: n.groupTone,
        iconKey: n.groupIconKey,
      });
      discoveredGroupIds.push(n.groupId);
    }
  }

  // Order lanes by flow direction (average topological column rank) when no
  // explicit groupOrder is supplied, always pinning "Unconnected" last.
  const isUnconnectedLane = (gid: string): boolean =>
    gid.toLowerCase() === "unconnected";

  const avgRankByGroup = new Map<string, number>();
  for (const gid of discoveredGroupIds) {
    const members = rawNodes.filter((n) => n.groupId === gid);
    const sum = members.reduce((acc, n) => acc + (rankById.get(n.id) ?? 0), 0);
    avgRankByGroup.set(gid, members.length > 0 ? sum / members.length : 0);
  }

  const flowSortedGroupIds = [...discoveredGroupIds].sort((a, b) => {
    const aUn = isUnconnectedLane(a) ? 1 : 0;
    const bUn = isUnconnectedLane(b) ? 1 : 0;
    if (aUn !== bUn) return aUn - bUn;
    const diff = (avgRankByGroup.get(a) ?? 0) - (avgRankByGroup.get(b) ?? 0);
    if (Math.abs(diff) > 1e-6) return diff;
    return discoveredGroupIds.indexOf(a) - discoveredGroupIds.indexOf(b);
  });

  const orderedGroupIds = groupOrder
    ? [
        ...groupOrder.filter(
          (id) => groupMetaById.has(id) && !isUnconnectedLane(id),
        ),
        ...flowSortedGroupIds.filter(
          (id) => !groupOrder.includes(id) && !isUnconnectedLane(id),
        ),
        ...flowSortedGroupIds.filter((id) => isUnconnectedLane(id)),
      ]
    : flowSortedGroupIds;

  // Count stacked rows per (groupId, rank)
  const slotCounts = new Map<string, number>();
  const maxRowsByGroup = new Map<string, number>();
  for (const gid of orderedGroupIds) {
    maxRowsByGroup.set(gid, 1);
  }
  for (const n of rawNodes) {
    const rank = rankById.get(n.id) ?? 0;
    const key = `${n.groupId}:${rank}`;
    const count = (slotCounts.get(key) ?? 0) + 1;
    slotCounts.set(key, count);
    if (count > (maxRowsByGroup.get(n.groupId) ?? 1)) {
      maxRowsByGroup.set(n.groupId, count);
    }
  }

  // Place nodes vertically inside each lane band
  const groupYById = new Map<string, number>();
  const groupHeightById = new Map<string, number>();
  let cursorY = CANVAS_ORIGIN_Y;
  for (const gid of orderedGroupIds) {
    const rows = maxRowsByGroup.get(gid) ?? 1;
    const bandHeight =
      LANE_HEADER_H +
      LANE_PAD_TOP +
      (rows - 1) * ROW_GAP +
      EXPLORER_NODE_HEIGHT +
      LANE_PAD_BOTTOM;
    groupYById.set(gid, cursorY);
    groupHeightById.set(gid, bandHeight);
    cursorY += bandHeight + LANE_GAP_Y;
  }

  // Barycenter ordering inside each (groupId, rank) stack to minimize edge crossings
  const undirectedNeighbors = new Map<string, string[]>();
  const rawNodeById = new Map(rawNodes.map((n, idx) => [n.id, { node: n, idx }]));
  for (const n of rawNodes) {
    undirectedNeighbors.set(n.id, []);
  }
  for (const e of validEdges) {
    undirectedNeighbors.get(e.source)?.push(e.target);
    undirectedNeighbors.get(e.target)?.push(e.source);
  }

  const getGroupCenterY = (gid: string): number =>
    (groupYById.get(gid) ?? CANVAS_ORIGIN_Y) +
    (groupHeightById.get(gid) ?? EXPLORER_NODE_HEIGHT) / 2;

  const bucketNodes = new Map<string, RawLayoutNode[]>();
  for (const n of rawNodes) {
    const rank = rankById.get(n.id) ?? 0;
    const key = `${n.groupId}:${rank}`;
    const list = bucketNodes.get(key) ?? [];
    list.push(n);
    bucketNodes.set(key, list);
  }

  const rowIdxById = new Map<string, number>();
  for (const [, bucket] of bucketNodes) {
    if (bucket.length <= 1) {
      if (bucket[0]) rowIdxById.set(bucket[0].id, 0);
      continue;
    }
    const sorted = [...bucket].sort((a, b) => {
      const score = (node: RawLayoutNode): number => {
        const nbrs = undirectedNeighbors.get(node.id) ?? [];
        if (nbrs.length === 0) return getGroupCenterY(node.groupId);
        let sum = 0;
        for (const nid of nbrs) {
          const entry = rawNodeById.get(nid);
          sum += entry ? getGroupCenterY(entry.node.groupId) : getGroupCenterY(node.groupId);
        }
        return sum / nbrs.length;
      };
      const diff = score(a) - score(b);
      if (Math.abs(diff) > 1e-6) return diff;
      return (rawNodeById.get(a.id)?.idx ?? 0) - (rawNodeById.get(b.id)?.idx ?? 0);
    });
    sorted.forEach((n, idx) => rowIdxById.set(n.id, idx));
  }

  const positionedNodes: ExplorerNode[] = rawNodes.map((n) => {
    const rank = rankById.get(n.id) ?? 0;
    const rowIdx = rowIdxById.get(n.id) ?? 0;

    const x = CANVAS_ORIGIN_X + LANE_PAD_X + rank * COL_GAP;
    const y =
      (groupYById.get(n.groupId) ?? CANVAS_ORIGIN_Y) +
      LANE_HEADER_H +
      LANE_PAD_TOP +
      rowIdx * ROW_GAP;

    return {
      id: n.id,
      title: n.title,
      titlePrefix: n.titlePrefix,
      subtitle: n.subtitle,
      groupId: n.groupId,
      x,
      y,
      width: EXPLORER_NODE_WIDTH,
      height: EXPLORER_NODE_HEIGHT,
      stepNumber: n.stepNumber,
      iconKey: n.iconKey,
      roleTag: n.roleTag,
      fanInCount: n.fanInCount,
      rankBadge: n.rankBadge,
      nodeState: n.nodeState,
      isEntry: n.isEntry,
      isCycle: n.isCycle,
      isUnscanned: n.isUnscanned,
      filePath: n.filePath,
    };
  });

  // Size every canvas lane strictly from its member nodes (aligned width across all lanes)
  const minNodeX = Math.min(...positionedNodes.map((n) => n.x));
  const maxNodeRight = Math.max(...positionedNodes.map((n) => n.x + n.width));
  const laneX = minNodeX - LANE_PAD_X;
  const laneWidth = Math.max(
    EXPLORER_NODE_WIDTH + LANE_PAD_X * 2,
    maxNodeRight - minNodeX + LANE_PAD_X * 2,
  );

  const groups: ExplorerGroup[] = orderedGroupIds.map((gid) => {
    const meta = groupMetaById.get(gid)!;
    return {
      id: gid,
      label: meta.label,
      x: laneX,
      y: groupYById.get(gid) ?? CANVAS_ORIGIN_Y,
      width: laneWidth,
      height: groupHeightById.get(gid) ?? 160,
      tone: meta.tone,
      iconKey: meta.iconKey,
    };
  });

  const routedEdges = routeExplorerEdges(positionedNodes, validEdges);
  return { nodes: positionedNodes, edges: routedEdges, groups };
};

/**
 * Deterministic orthogonal edge routing with per-edge channel offsets so no two
 * edges share a collinear segment longer than 12px, and collision-free pill placement.
 */
export const routeExplorerEdges = (
  nodes: readonly ExplorerNode[],
  rawEdges: readonly RawLayoutEdge[],
): readonly ExplorerEdge[] => {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const nodeBoxes: BoxRect[] = nodes.map((n) => ({
    x: n.x,
    y: n.y,
    width: n.width,
    height: n.height,
  }));

  const placedSegments: Segment[] = [];
  const placedPills: BoxRect[] = [];
  const arrowheadBoxes: BoxRect[] = [];
  const portUsage = new Map<string, number>();

  const nextPortOffset = (nodeId: string, side: string): number => {
    const key = `${nodeId}:${side}`;
    const count = portUsage.get(key) ?? 0;
    portUsage.set(key, count + 1);
    if (count === 0) return 0;
    const sign = count % 2 === 1 ? 1 : -1;
    const step = Math.ceil(count / 2);
    return sign * step * 16;
  };

  const hasOverlap = (candidatePoints: readonly ExplorerPoint[]): boolean => {
    const segs = getPolylineSegments(candidatePoints);
    for (const seg of segs) {
      for (const existing of placedSegments) {
        if (computeCollinearOverlapLength(seg, existing) > 12) {
          return true;
        }
      }
    }
    return false;
  };

  const routed: ExplorerEdge[] = [];

  rawEdges.forEach((edge, idx) => {
    const src = nodeById.get(edge.source);
    const tgt = nodeById.get(edge.target);
    if (!src || !tgt) {
      return;
    }

    const dx = tgt.x - src.x;
    const dy = tgt.y - src.y;

    let sourceHandle: "top" | "right" | "bottom" | "left" = "right";
    let targetHandle: "top" | "right" | "bottom" | "left" = "left";

    if (Math.abs(dx) < 20) {
      // Same column: use bottom -> top or top -> bottom
      if (dy >= 0) {
        sourceHandle = "bottom";
        targetHandle = "top";
      } else {
        sourceHandle = "top";
        targetHandle = "bottom";
      }
    } else if (dx > 0) {
      sourceHandle = "right";
      targetHandle = "left";
    } else {
      // Backward / retry / cycle edge
      sourceHandle = dy >= 0 ? "bottom" : "top";
      targetHandle = dy >= 0 ? "top" : "bottom";
    }

    const srcPortOffset = nextPortOffset(src.id, sourceHandle);
    const tgtPortOffset = nextPortOffset(tgt.id, targetHandle);
    const start = getHandlePoint(src, sourceHandle, srcPortOffset);
    const end = getHandlePoint(tgt, targetHandle, tgtPortOffset);

    let chosenOffset = 0;
    let chosenPoints: ExplorerPoint[] = [];

    const buildWaypoints = (channelIdx: number): ExplorerPoint[] => {
      const sign = channelIdx === 0 ? 0 : channelIdx % 2 === 1 ? 1 : -1;
      const mag = Math.ceil(channelIdx / 2) * CHANNEL_SPACING;
      const offset = sign * mag;

      if (sourceHandle === "right" && targetHandle === "left") {
        const midX = (start.x + end.x) / 2 + offset;
        if (Math.abs(start.y - end.y) < 1 && channelIdx === 0) {
          return [start, end];
        }
        return [
          start,
          { x: midX, y: start.y },
          { x: midX, y: end.y },
          end,
        ];
      }

      if (
        (sourceHandle === "bottom" && targetHandle === "top") ||
        (sourceHandle === "top" && targetHandle === "bottom")
      ) {
        const midY = (start.y + end.y) / 2 + offset;
        if (Math.abs(start.x - end.x) < 1 && channelIdx === 0) {
          return [start, end];
        }
        return [
          start,
          { x: start.x, y: midY },
          { x: end.x, y: midY },
          end,
        ];
      }

      const midX = (start.x + end.x) / 2 + offset;
      return [
        start,
        { x: midX, y: start.y },
        { x: midX, y: end.y },
        end,
      ];
    };

    for (let attempt = 0; attempt < 16; attempt += 1) {
      const candidate = buildWaypoints(attempt);
      if (!hasOverlap(candidate)) {
        chosenPoints = candidate;
        chosenOffset =
          attempt === 0
            ? 0
            : (attempt % 2 === 1 ? 1 : -1) * Math.ceil(attempt / 2) * CHANNEL_SPACING;
        break;
      }
    }

    if (chosenPoints.length === 0) {
      chosenOffset = (idx + 1) * CHANNEL_SPACING;
      chosenPoints = buildWaypoints(idx + 1);
    }

    placedSegments.push(...getPolylineSegments(chosenPoints));

    // Reserve arrowhead bounding box at target endpoint
    arrowheadBoxes.push({
      x: end.x - 14,
      y: end.y - 14,
      width: 28,
      height: 28,
    });

    // Place pill cleanly if this edge has a stepNumber or errorTag
    let pill: ExplorerPillPlacement | undefined;
    if (edge.stepNumber !== undefined || edge.errorTag) {
      const mid = getPolylineMidpoint(chosenPoints);
      const length = getPolylineLength(chosenPoints);
      const candidateOffsets: readonly (readonly [number, number])[] =
        length >= 110
          ? [
              [0, 0],
              [0, -26],
              [0, 26],
              [26, 0],
              [-26, 0],
              [26, -26],
              [-26, 26],
              [0, -52],
              [0, 52],
            ]
          : [
              [0, -26],
              [0, 26],
              [28, 0],
              [-28, 0],
              [28, -26],
              [-28, 26],
              [0, -52],
              [0, 52],
            ];

      let pillX = mid.x;
      let pillY = mid.y;
      let needsLeader = false;

      for (const [ox, oy] of candidateOffsets) {
        const cx = mid.x + ox;
        const cy = mid.y + oy;
        const box: BoxRect = {
          x: cx - EXPLORER_PILL_SIZE / 2,
          y: cy - EXPLORER_PILL_SIZE / 2,
          width: EXPLORER_PILL_SIZE,
          height: EXPLORER_PILL_SIZE,
        };

        const hitsNode = nodeBoxes.some((nb) => rectsOverlap(box, nb, 6));
        const hitsArrow = arrowheadBoxes.some((ab) => rectsOverlap(box, ab, 4));
        const hitsPill = placedPills.some((pb) => rectsOverlap(box, pb, 6));

        if (!hitsNode && !hitsArrow && !hitsPill) {
          pillX = cx;
          pillY = cy;
          needsLeader = Math.hypot(ox, oy) >= 18;
          break;
        }
      }

      placedPills.push({
        x: pillX - EXPLORER_PILL_SIZE / 2,
        y: pillY - EXPLORER_PILL_SIZE / 2,
        width: EXPLORER_PILL_SIZE,
        height: EXPLORER_PILL_SIZE,
      });

      pill = {
        x: pillX,
        y: pillY,
        anchorX: mid.x,
        anchorY: mid.y,
        needsLeader,
      };
    }

    routed.push({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle,
      targetHandle,
      kind: edge.kind,
      stepNumber: edge.stepNumber,
      label: edge.label,
      errorTag: edge.errorTag,
      isCycle: edge.isCycle,
      isInferred: edge.isInferred,
      alwaysShowVerb: edge.alwaysShowVerb,
      channelOffset: chosenOffset,
      waypoints: chosenPoints,
      ...(pill ? { pill } : {}),
    });
  });

  return routed;
};

/**
 * Computes the SVG rounded-corner orthogonal path string from waypoints.
 */
export const buildRoundedOrthogonalPath = (
  points: readonly ExplorerPoint[],
  radius = 8,
): string => {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const len1 = Math.hypot(v1x, v1y);

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len2 = Math.hypot(v2x, v2y);

    const r = Math.min(radius, len1 / 2, len2 / 2);
    if (r <= 0.5 || len1 === 0 || len2 === 0) {
      d += ` L ${curr.x} ${curr.y}`;
      continue;
    }

    const p1x = curr.x - (v1x / len1) * r;
    const p1y = curr.y - (v1y / len1) * r;
    const p2x = curr.x + (v2x / len2) * r;
    const p2y = curr.y + (v2y / len2) * r;

    d += ` L ${p1x} ${p1y} Q ${curr.x} ${curr.y} ${p2x} ${p2y}`;
  }

  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
};

/**
 * Computes fitted viewport scale & fill ratio for layout verification tests.
 */
export const computeFittedViewportMetrics = (
  groups: readonly ExplorerGroup[],
  nodes: readonly ExplorerNode[],
  viewportWidth: number,
  viewportHeight: number,
  padding = 0.12,
  maxZoom = 1.6,
): { readonly zoom: number; readonly widthFillRatio: number } => {
  const boxes: BoxRect[] = [
    ...groups.map((g) => ({ x: g.x, y: g.y, width: g.width, height: g.height })),
    ...nodes.map((n) => ({ x: n.x, y: n.y, width: n.width, height: n.height })),
  ];
  if (boxes.length === 0) {
    return { zoom: 1, widthFillRatio: 0 };
  }

  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));

  const contentW = Math.max(1, maxX - minX);
  const contentH = Math.max(1, maxY - minY);

  const availW = viewportWidth * (1 - padding * 2);
  const availH = viewportHeight * (1 - padding * 2);

  const zoom = Math.min(maxZoom, Math.max(0.2, Math.min(availW / contentW, availH / contentH)));
  const widthFillRatio = (contentW * zoom) / viewportWidth;

  return { zoom, widthFillRatio };
};

/**
 * Shortest-path BFS between two nodes (undirected fallback if no directed path exists).
 */
export const findShortestPath = (
  edges: readonly ExplorerEdge[],
  startId: string,
  endId: string,
): { readonly nodeIds: readonly string[]; readonly edgeIds: readonly string[] } | null => {
  if (startId === endId) {
    return { nodeIds: [startId], edgeIds: [] };
  }

  const runBfs = (directed: boolean) => {
    const adj = new Map<string, Array<{ to: string; edgeId: string }>>();
    for (const e of edges) {
      const list = adj.get(e.source) ?? [];
      list.push({ to: e.target, edgeId: e.id });
      adj.set(e.source, list);
      if (!directed) {
        const rev = adj.get(e.target) ?? [];
        rev.push({ to: e.source, edgeId: e.id });
        adj.set(e.target, rev);
      }
    }

    const visited = new Set<string>([startId]);
    const parent = new Map<string, { prev: string; edgeId: string }>();
    const queue = [startId];
    let head = 0;

    while (head < queue.length) {
      const curr = queue[head++];
      for (const next of adj.get(curr) ?? []) {
        if (visited.has(next.to)) continue;
        visited.add(next.to);
        parent.set(next.to, { prev: curr, edgeId: next.edgeId });
        if (next.to === endId) {
          const nodeIds: string[] = [endId];
          const edgeIds: string[] = [];
          let cur = endId;
          while (cur !== startId) {
            const p = parent.get(cur)!;
            edgeIds.push(p.edgeId);
            nodeIds.push(p.prev);
            cur = p.prev;
          }
          return {
            nodeIds: nodeIds.reverse(),
            edgeIds: edgeIds.reverse(),
          };
        }
        queue.push(next.to);
      }
    }
    return null;
  };

  return runBfs(true) ?? runBfs(false);
};

/**
 * Computes full upstream + downstream connected trace from a hovered node.
 */
export const computeHoverTrace = (
  edges: readonly ExplorerEdge[],
  nodeId: string,
): { readonly nodeIds: Set<string>; readonly edgeIds: Set<string> } => {
  const nodeIds = new Set<string>([nodeId]);
  const edgeIds = new Set<string>();

  // Downstream
  const downQueue = [nodeId];
  const downSeen = new Set([nodeId]);
  while (downQueue.length > 0) {
    const cur = downQueue.shift()!;
    for (const e of edges) {
      if (e.source === cur) {
        edgeIds.add(e.id);
        nodeIds.add(e.target);
        if (!downSeen.has(e.target)) {
          downSeen.add(e.target);
          downQueue.push(e.target);
        }
      }
    }
  }

  // Upstream
  const upQueue = [nodeId];
  const upSeen = new Set([nodeId]);
  while (upQueue.length > 0) {
    const cur = upQueue.shift()!;
    for (const e of edges) {
      if (e.target === cur) {
        edgeIds.add(e.id);
        nodeIds.add(e.source);
        if (!upSeen.has(e.source)) {
          upSeen.add(e.source);
          upQueue.push(e.source);
        }
      }
    }
  }

  return { nodeIds, edgeIds };
};
