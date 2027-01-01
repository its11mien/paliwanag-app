import type {
  ExplorerEdge,
  ExplorerEdgeKind,
  ExplorerGroup,
  ExplorerGroupSummary,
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

const COL_GAP = 332; // 332 - 220 = 112px stage gutter (>= 80px)
const ROW_GAP = 100; // 72px node + 28px vertical gap (>= 24px)
const LANE_HEADER_H = 28;
const LANE_PAD_X = 36;
const LANE_PAD_TOP = 28;
const LANE_PAD_BOTTOM = 28;
const LANE_GAP_Y = 32;
const CANVAS_ORIGIN_X = 32;
const CANVAS_ORIGIN_Y = 32;
const CHANNEL_SPACING = 18;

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
 * Returns true if an axis-aligned (or general) segment crosses inside `rect`
 * expanded by `margin`. Used both by the gutter router and by layout tests.
 */
export const segmentIntersectsRect = (
  seg: Segment,
  rect: BoxRect,
  margin = 2,
): boolean => {
  const rx1 = rect.x - margin;
  const ry1 = rect.y - margin;
  const rx2 = rect.x + rect.width + margin;
  const ry2 = rect.y + rect.height + margin;

  if (Math.abs(seg.y1 - seg.y2) <= 1) {
    const y = (seg.y1 + seg.y2) / 2;
    if (y <= ry1 || y >= ry2) return false;
    const minX = Math.min(seg.x1, seg.x2);
    const maxX = Math.max(seg.x1, seg.x2);
    return maxX > rx1 && minX < rx2;
  }

  if (Math.abs(seg.x1 - seg.x2) <= 1) {
    const x = (seg.x1 + seg.x2) / 2;
    if (x <= rx1 || x >= rx2) return false;
    const minY = Math.min(seg.y1, seg.y2);
    const maxY = Math.max(seg.y1, seg.y2);
    return maxY > ry1 && minY < ry2;
  }

  const minX = Math.min(seg.x1, seg.x2);
  const maxX = Math.max(seg.x1, seg.x2);
  const minY = Math.min(seg.y1, seg.y2);
  const maxY = Math.max(seg.y1, seg.y2);
  return maxX > rx1 && minX < rx2 && maxY > ry1 && minY < ry2;
};

/**
 * Checks whether any segment of a routed edge polyline crosses over a node card.
 * Endpoint nodes allow boundary contact on the first/last segment only (never interior penetration).
 */
export const polylineCrossesAnyNode = (
  points: readonly ExplorerPoint[],
  nodes: readonly ExplorerNode[],
  sourceId: string,
  targetId: string,
  margin = 2,
): boolean => {
  const segs = getPolylineSegments(points);
  for (let i = 0; i < segs.length; i += 1) {
    const seg = segs[i];
    for (const node of nodes) {
      const isSrc = node.id === sourceId;
      const isTgt = node.id === targetId;
      if (isSrc && i === 0) {
        if (segmentIntersectsRect(seg, node, -2)) return true;
        continue;
      }
      if (isTgt && i === segs.length - 1) {
        if (segmentIntersectsRect(seg, node, -2)) return true;
        continue;
      }
      if (segmentIntersectsRect(seg, node, margin)) {
        return true;
      }
    }
  }
  return false;
};

const mergeIntervals = (
  intervals: readonly (readonly [number, number])[],
): Array<[number, number]> => {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [[sorted[0][0], sorted[0][1]]];
  for (let i = 1; i < sorted.length; i += 1) {
    const last = merged[merged.length - 1];
    if (sorted[i][0] <= last[1] + 2) {
      last[1] = Math.max(last[1], sorted[i][1]);
    } else {
      merged.push([sorted[i][0], sorted[i][1]]);
    }
  }
  return merged;
};

const findOpenHorizontalChannels = (nodes: readonly ExplorerNode[]): number[] => {
  const bands = mergeIntervals(nodes.map((n) => [n.y, n.y + n.height]));
  if (bands.length === 0) return [];
  const channels: number[] = [bands[0][0] - 20];
  for (let i = 0; i < bands.length - 1; i += 1) {
    const gapStart = bands[i][1];
    const gapEnd = bands[i + 1][0];
    if (gapEnd - gapStart >= 10) {
      channels.push((gapStart + gapEnd) / 2);
    }
  }
  channels.push(bands[bands.length - 1][1] + 20);
  return channels;
};

const findOpenVerticalChannels = (nodes: readonly ExplorerNode[]): number[] => {
  const bands = mergeIntervals(nodes.map((n) => [n.x, n.x + n.width]));
  if (bands.length === 0) return [];
  const channels: number[] = [bands[0][0] - 22];
  for (let i = 0; i < bands.length - 1; i += 1) {
    const gapStart = bands[i][1];
    const gapEnd = bands[i + 1][0];
    if (gapEnd - gapStart >= 10) {
      channels.push((gapStart + gapEnd) / 2);
    }
  }
  channels.push(bands[bands.length - 1][1] + 22);
  return channels;
};

const findBestOpenSegmentMidpoint = (
  points: readonly ExplorerPoint[],
  nodeBoxes: readonly BoxRect[],
): ExplorerPoint => {
  const segs = getPolylineSegments(points);
  if (segs.length === 0) return getPolylineMidpoint(points);

  // Prefer the longest interior gutter segment (does not touch source/target borders)
  const interior = segs.length > 2 ? segs.slice(1, -1) : segs;
  const ranked = [...interior].sort(
    (a, b) =>
      Math.hypot(b.x2 - b.x1, b.y2 - b.y1) -
      Math.hypot(a.x2 - a.x1, a.y2 - a.y1),
  );

  for (const seg of ranked) {
    const mid = { x: (seg.x1 + seg.x2) / 2, y: (seg.y1 + seg.y2) / 2 };
    const box: BoxRect = {
      x: mid.x - EXPLORER_PILL_SIZE / 2,
      y: mid.y - EXPLORER_PILL_SIZE / 2,
      width: EXPLORER_PILL_SIZE,
      height: EXPLORER_PILL_SIZE,
    };
    if (!nodeBoxes.some((nb) => rectsOverlap(box, nb, 6))) {
      return mid;
    }
  }

  return getPolylineMidpoint(points);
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
 * Deterministic obstacle-free orthogonal edge routing strictly through open
 * vertical/horizontal gutters (never crossing over any node card), with
 * per-edge channel separation and collision-free pill placement.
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

  const openYs = findOpenHorizontalChannels(nodes);
  const openXs = findOpenVerticalChannels(nodes);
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
    return sign * step * 10;
  };

  const hasCollinearOverlap = (
    candidatePoints: readonly ExplorerPoint[],
  ): boolean => {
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

  const nearestOpenX = (targetX: number, minX?: number, maxX?: number): number => {
    const pool = openXs.filter(
      (x) =>
        (minX === undefined || x >= minX) &&
        (maxX === undefined || x <= maxX),
    );
    const list = pool.length > 0 ? pool : openXs;
    if (list.length === 0) return targetX;
    return [...list].sort(
      (a, b) => Math.abs(a - targetX) - Math.abs(b - targetX),
    )[0];
  };

  const sortedOpenYsNear = (targetY: number): number[] =>
    [...openYs].sort((a, b) => Math.abs(a - targetY) - Math.abs(b - targetY));

  const routed: ExplorerEdge[] = [];

  rawEdges.forEach((edge, idx) => {
    const src = nodeById.get(edge.source);
    const tgt = nodeById.get(edge.target);
    if (!src || !tgt) {
      return;
    }

    const dx = tgt.x - src.x;
    const dy = tgt.y - src.y;
    const sameColumn = Math.abs(dx) < 24;

    const hasIntermediateInColumn =
      sameColumn &&
      nodes.some(
        (n) =>
          n.id !== src.id &&
          n.id !== tgt.id &&
          Math.abs(n.x - src.x) < src.width * 0.8 &&
          n.y + n.height > Math.min(src.y, tgt.y) + 2 &&
          n.y < Math.max(src.y + src.height, tgt.y + tgt.height) - 2,
      );

    interface RouteCandidate {
      readonly sourceHandle: "top" | "right" | "bottom" | "left";
      readonly targetHandle: "top" | "right" | "bottom" | "left";
      readonly points: ExplorerPoint[];
      readonly offset: number;
    }

    const candidates: RouteCandidate[] = [];
    const shiftSeq = [0, 1, -1, 2, -2, 3, -3, 4, -4];

    if (sameColumn && !hasIntermediateInColumn) {
      // Adjacent same-column nodes: direct bottom -> top or top -> bottom
      const sH: "bottom" | "top" = dy >= 0 ? "bottom" : "top";
      const tH: "top" | "bottom" = dy >= 0 ? "top" : "bottom";
      const start = getHandlePoint(src, sH, nextPortOffset(src.id, sH));
      const end = getHandlePoint(tgt, tH, nextPortOffset(tgt.id, tH));
      const baseY = (start.y + end.y) / 2;
      for (const s of shiftSeq) {
        const off = s * 10;
        const pts: ExplorerPoint[] =
          Math.abs(start.x - end.x) < 1 && s === 0
            ? [start, end]
            : [
                start,
                { x: start.x, y: baseY + off },
                { x: end.x, y: baseY + off },
                end,
              ];
        candidates.push({ sourceHandle: sH, targetHandle: tH, points: pts, offset: off });
      }
    }

    if (sameColumn && hasIntermediateInColumn) {
      // Same-column non-adjacent (e.g. row 1 -> row 3): route strictly out into the vertical gutter beside the column
      const rightBaseGutter = nearestOpenX(
        src.x + src.width + 24,
        src.x + src.width + 8,
      );
      const leftBaseGutter = nearestOpenX(src.x - 24, undefined, src.x - 8);
      const startR = getHandlePoint(src, "right", nextPortOffset(src.id, "right"));
      const endR = getHandlePoint(tgt, "right", nextPortOffset(tgt.id, "right"));
      const startL = getHandlePoint(src, "left", nextPortOffset(src.id, "left"));
      const endL = getHandlePoint(tgt, "left", nextPortOffset(tgt.id, "left"));

      for (const s of shiftSeq) {
        const off = s * 14;
        const gxR = rightBaseGutter + off;
        candidates.push({
          sourceHandle: "right",
          targetHandle: "right",
          points: [startR, { x: gxR, y: startR.y }, { x: gxR, y: endR.y }, endR],
          offset: off,
        });
        const gxL = leftBaseGutter - off;
        candidates.push({
          sourceHandle: "left",
          targetHandle: "left",
          points: [startL, { x: gxL, y: startL.y }, { x: gxL, y: endL.y }, endL],
          offset: -off,
        });
      }
    }

    if (!sameColumn && dx > 0) {
      // Forward cross-column edge
      const start = getHandlePoint(src, "right", nextPortOffset(src.id, "right"));
      const end = getHandlePoint(tgt, "left", nextPortOffset(tgt.id, "left"));

      // 1. Direct 2-bend through an open vertical gutter between src and tgt
      const midBaseX = nearestOpenX(
        (start.x + end.x) / 2,
        start.x + 12,
        end.x - 12,
      );
      for (const s of shiftSeq) {
        const off = s * CHANNEL_SPACING;
        const mx = midBaseX + off;
        if (mx <= start.x + 6 || mx >= end.x - 6) continue;
        const pts: ExplorerPoint[] =
          Math.abs(start.y - end.y) < 1 && s === 0
            ? [start, end]
            : [start, { x: mx, y: start.y }, { x: mx, y: end.y }, end];
        candidates.push({
          sourceHandle: "right",
          targetHandle: "left",
          points: pts,
          offset: off,
        });
      }

      // 2. 4-bend gutter detour via open vertical gutters + open horizontal row/lane gap
      const srcGutter = nearestOpenX(src.x + src.width + 20, src.x + src.width + 8);
      const tgtGutter = nearestOpenX(tgt.x - 20, undefined, tgt.x - 8);
      const yChannels = sortedOpenYsNear((start.y + end.y) / 2);
      for (const baseY of yChannels) {
        for (const s of [0, 1, -1, 2, -2]) {
          const yOff = s * 8;
          const xOff = s * 10;
          const gx1 = srcGutter + xOff;
          const gx2 = tgtGutter - xOff;
          const sy = baseY + yOff;
          candidates.push({
            sourceHandle: "right",
            targetHandle: "left",
            points: [
              start,
              { x: gx1, y: start.y },
              { x: gx1, y: sy },
              { x: gx2, y: sy },
              { x: gx2, y: end.y },
              end,
            ],
            offset: xOff || yOff,
          });
        }
      }
    }

    if (!sameColumn && dx < 0) {
      // Backward / retry / cycle edge: route strictly through horizontal lane gaps
      const goDown = dy >= 0;
      const sH: "bottom" | "top" = goDown ? "bottom" : "top";
      const tH: "top" | "bottom" = goDown ? "top" : "bottom";
      const startV = getHandlePoint(src, sH, nextPortOffset(src.id, sH));
      const endV = getHandlePoint(tgt, tH, nextPortOffset(tgt.id, tH));
      const startR = getHandlePoint(src, "right", nextPortOffset(src.id, "right"));
      const endL = getHandlePoint(tgt, "left", nextPortOffset(tgt.id, "left"));

      const yChannels = sortedOpenYsNear((startV.y + endV.y) / 2);
      for (const baseY of yChannels) {
        for (const s of [0, 1, -1, 2, -2]) {
          const sy = baseY + s * 8;
          candidates.push({
            sourceHandle: sH,
            targetHandle: tH,
            points: [
              startV,
              { x: startV.x, y: sy },
              { x: endV.x, y: sy },
              endV,
            ],
            offset: s * 8,
          });
        }
      }

      const srcGutter = nearestOpenX(src.x + src.width + 20, src.x + src.width + 8);
      const tgtGutter = nearestOpenX(tgt.x - 20, undefined, tgt.x - 8);
      for (const baseY of yChannels) {
        for (const s of [0, 1, -1, 2, -2]) {
          const sy = baseY + s * 8;
          const gx1 = srcGutter + s * 10;
          const gx2 = tgtGutter - s * 10;
          candidates.push({
            sourceHandle: "right",
            targetHandle: "left",
            points: [
              startR,
              { x: gx1, y: startR.y },
              { x: gx1, y: sy },
              { x: gx2, y: sy },
              { x: gx2, y: endL.y },
              endL,
            ],
            offset: s * 10,
          });
        }
      }
    }

    // Priority 1: zero node intersections AND zero collinear overlap (>12px)
    let chosen: RouteCandidate | undefined = candidates.find(
      (c) =>
        !polylineCrossesAnyNode(c.points, nodes, src.id, tgt.id, 2) &&
        !hasCollinearOverlap(c.points),
    );

    // Priority 2: zero node intersections (never cross a node card!)
    if (!chosen) {
      chosen = candidates.find(
        (c) => !polylineCrossesAnyNode(c.points, nodes, src.id, tgt.id, 1),
      );
    }

    // Guaranteed outer-channel fallback if graph is unusually tight
    if (!chosen) {
      const topY = (openYs[0] ?? CANVAS_ORIGIN_Y - 20) - (idx + 1) * 10;
      const start = getHandlePoint(src, "right", 0);
      const end = getHandlePoint(tgt, "left", 0);
      const gx1 = nearestOpenX(src.x + src.width + 18, src.x + src.width + 6);
      const gx2 = nearestOpenX(tgt.x - 18, undefined, tgt.x - 6);
      chosen = {
        sourceHandle: "right",
        targetHandle: "left",
        points: [
          start,
          { x: gx1, y: start.y },
          { x: gx1, y: topY },
          { x: gx2, y: topY },
          { x: gx2, y: end.y },
          end,
        ],
        offset: (idx + 1) * 10,
      };
    }

    const { sourceHandle, targetHandle, points: chosenPoints, offset: chosenOffset } =
      chosen;
    const end = chosenPoints[chosenPoints.length - 1];

    placedSegments.push(...getPolylineSegments(chosenPoints));

    // Reserve arrowhead bounding box at target endpoint
    arrowheadBoxes.push({
      x: end.x - 14,
      y: end.y - 14,
      width: 28,
      height: 28,
    });

    // Place numbered step pill centered on the open gutter segment, never overlapping nodes or arrowheads
    let pill: ExplorerPillPlacement | undefined;
    if (edge.stepNumber !== undefined || edge.errorTag) {
      const mid = findBestOpenSegmentMidpoint(chosenPoints, nodeBoxes);
      const length = getPolylineLength(chosenPoints);
      const candidateOffsets: readonly (readonly [number, number])[] =
        length >= 100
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

        const hitsNode = nodeBoxes.some((nb) => rectsOverlap(box, nb, 8));
        const hitsArrow = arrowheadBoxes.some((ab) => rectsOverlap(box, ab, 6));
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

export interface FileMapLayoutOptions {
  readonly groupOrder?: readonly string[];
  readonly bundleFolderEdges?: boolean;
  readonly targetAspectRatio?: number;
}

const FM_NODE_GAP_X = 36; // >= 32px horizontal gap between nodes inside groups
const FM_NODE_GAP_Y = 28; // >= 24px vertical gap between nodes inside groups
const FM_GROUP_PAD = 24;
const FM_GROUP_HEADER_H = 32;
const FM_STAGE_GUTTER_X = 88; // >= 80px stage gutter between groups
const FM_GROUP_GAP_Y = 32;

const defaultGroupCols = (count: number): number =>
  count <= 3 ? 1 : count <= 8 ? 2 : 3;

/**
 * Deterministic left-to-right layered compound layout for File Map (zero external deps):
 * - Separates Unconnected files out of the main canvas so they render in a collapsed bottom pill.
 * - Places folder/layer groups left-to-right by import direction (64px stage gutters).
 * - Sizes each group from `cols = n <= 3 ? 1 : n <= 8 ? 2 : 3` and runs up to 3 aspect-ratio
 *   balancing iterations targeting the canvas aspect ratio (+/- 20%).
 * - Optionally bundles cross-group edges into one trunk per group pair routed inside the 64px gutter.
 */
export const layoutFileMapGraph = (
  rawNodes: readonly RawLayoutNode[],
  rawEdges: readonly RawLayoutEdge[],
  options: FileMapLayoutOptions = {},
): {
  readonly nodes: readonly ExplorerNode[];
  readonly edges: readonly ExplorerEdge[];
  readonly groups: readonly ExplorerGroup[];
  readonly unconnectedNodes: readonly ExplorerNode[];
  readonly groupSummaries: readonly ExplorerGroupSummary[];
} => {
  const {
    groupOrder,
    bundleFolderEdges = true,
    targetAspectRatio = 1.65,
  } = options;

  const isUnconnected = (gid: string) => gid.toLowerCase() === "unconnected";
  const connectedRaw = rawNodes.filter((n) => !isUnconnected(n.groupId));
  const unconnectedRaw = rawNodes.filter((n) => isUnconnected(n.groupId));

  const unconnectedNodes: ExplorerNode[] = unconnectedRaw.map((n, idx) => ({
    id: n.id,
    title: n.title,
    titlePrefix: n.titlePrefix,
    subtitle: n.subtitle,
    groupId: n.groupId,
    x: idx * (EXPLORER_NODE_WIDTH + FM_NODE_GAP_X),
    y: 0,
    width: EXPLORER_NODE_WIDTH,
    height: 40,
    iconKey: n.iconKey,
    roleTag: n.roleTag,
    fanInCount: n.fanInCount,
    rankBadge: n.rankBadge,
    nodeState: n.nodeState,
    isEntry: n.isEntry,
    isCycle: n.isCycle,
    isUnscanned: n.isUnscanned,
    filePath: n.filePath,
  }));

  if (connectedRaw.length === 0) {
    return {
      nodes: [],
      edges: [],
      groups: [],
      unconnectedNodes,
      groupSummaries: [],
    };
  }

  const connectedIdSet = new Set(connectedRaw.map((n) => n.id));
  const validEdges = rawEdges.filter(
    (e) =>
      e.source !== e.target &&
      connectedIdSet.has(e.source) &&
      connectedIdSet.has(e.target),
  );

  // Group member buckets
  const membersByGroup = new Map<string, RawLayoutNode[]>();
  const groupIds: string[] = [];
  for (const n of connectedRaw) {
    if (!membersByGroup.has(n.groupId)) {
      membersByGroup.set(n.groupId, []);
      groupIds.push(n.groupId);
    }
    membersByGroup.get(n.groupId)!.push(n);
  }

  // Compute left-to-right stage index per group from inter-group import direction
  const groupByNodeId = new Map(connectedRaw.map((n) => [n.id, n.groupId]));
  const groupOut = new Map<string, Set<string>>();
  const groupInDeg = new Map<string, number>();
  for (const gid of groupIds) {
    groupOut.set(gid, new Set());
    groupInDeg.set(gid, 0);
  }
  for (const e of validEdges) {
    const sg = groupByNodeId.get(e.source);
    const tg = groupByNodeId.get(e.target);
    if (sg && tg && sg !== tg && !groupOut.get(sg)!.has(tg)) {
      groupOut.get(sg)!.add(tg);
      groupInDeg.set(tg, (groupInDeg.get(tg) ?? 0) + 1);
    }
  }

  const stageByGroup = new Map<string, number>();
  if (groupOrder && groupOrder.length > 0) {
    // Respect explicit layer order when provided
    const filteredOrder = groupOrder.filter((g) => membersByGroup.has(g));
    filteredOrder.forEach((gid, idx) => stageByGroup.set(gid, idx));
  }

  if (stageByGroup.size === 0) {
    const queue: string[] = [];
    for (const gid of groupIds) {
      if ((groupInDeg.get(gid) ?? 0) === 0) {
        stageByGroup.set(gid, 0);
        queue.push(gid);
      }
    }
    if (queue.length === 0 && groupIds[0]) {
      stageByGroup.set(groupIds[0], 0);
      queue.push(groupIds[0]);
    }
    let head = 0;
    while (head < queue.length) {
      const u = queue[head++];
      const uStage = stageByGroup.get(u) ?? 0;
      for (const v of groupOut.get(u) ?? []) {
        const nextStage = Math.min(groupIds.length - 1, uStage + 1);
        if ((stageByGroup.get(v) ?? -1) < nextStage) {
          stageByGroup.set(v, nextStage);
          queue.push(v);
        }
      }
    }
    // Assign any unvisited (cycle-only) groups cleanly across stages
    let fallbackStage = 0;
    for (const gid of groupIds) {
      if (!stageByGroup.has(gid)) {
        stageByGroup.set(gid, fallbackStage % Math.max(1, Math.min(3, groupIds.length)));
        fallbackStage += 1;
      }
    }
  }

  // Group into ordered stages
  const stageMap = new Map<number, string[]>();
  for (const gid of groupIds) {
    const st = stageByGroup.get(gid) ?? 0;
    const list = stageMap.get(st) ?? [];
    list.push(gid);
    stageMap.set(st, list);
  }
  const orderedStages = Array.from(stageMap.keys())
    .sort((a, b) => a - b)
    .map((k) => stageMap.get(k)!);

  // Aspect-ratio balancing loop (up to 3 iterations)
  const colsByGroup = new Map<string, number>();
  for (const gid of groupIds) {
    colsByGroup.set(gid, defaultGroupCols(membersByGroup.get(gid)!.length));
  }

  const measureGeometry = (colsMap: Map<string, number>) => {
    const groupsOut: ExplorerGroup[] = [];
    const nodesOut: ExplorerNode[] = [];
    let cursorX = CANVAS_ORIGIN_X;
    let maxBottom = CANVAS_ORIGIN_Y;

    for (const stageGroups of orderedStages) {
      let stageMaxW = 0;
      let cursorY = CANVAS_ORIGIN_Y;

      const stageBoxes = stageGroups.map((gid) => {
        const members = membersByGroup.get(gid)!;
        const cols = Math.max(1, Math.min(3, colsMap.get(gid) ?? 1));
        const rows = Math.ceil(members.length / cols);
        const w =
          cols * EXPLORER_NODE_WIDTH +
          (cols - 1) * FM_NODE_GAP_X +
          FM_GROUP_PAD * 2;
        const h =
          FM_GROUP_HEADER_H +
          rows * EXPLORER_NODE_HEIGHT +
          Math.max(0, rows - 1) * FM_NODE_GAP_Y +
          FM_GROUP_PAD * 2;
        if (w > stageMaxW) stageMaxW = w;
        return { gid, members, cols, w, h };
      });

      for (const box of stageBoxes) {
        const sample = box.members[0];
        const gx = cursorX;
        const gy = cursorY;
        groupsOut.push({
          id: box.gid,
          label: sample.groupLabel,
          x: gx,
          y: gy,
          width: box.w,
          height: box.h,
          tone: sample.groupTone,
          iconKey: sample.groupIconKey,
          fileCount: box.members.length,
        });

        box.members.forEach((m, idx) => {
          const col = idx % box.cols;
          const row = Math.floor(idx / box.cols);
          const nx = gx + FM_GROUP_PAD + col * (EXPLORER_NODE_WIDTH + FM_NODE_GAP_X);
          const ny =
            gy +
            FM_GROUP_HEADER_H +
            FM_GROUP_PAD +
            row * (EXPLORER_NODE_HEIGHT + FM_NODE_GAP_Y);
          nodesOut.push({
            id: m.id,
            title: m.title,
            titlePrefix: m.titlePrefix,
            subtitle: m.subtitle,
            groupId: m.groupId,
            x: nx,
            y: ny,
            width: EXPLORER_NODE_WIDTH,
            height: EXPLORER_NODE_HEIGHT,
            stepNumber: m.stepNumber,
            iconKey: m.iconKey,
            roleTag: m.roleTag,
            fanInCount: m.fanInCount,
            rankBadge: m.rankBadge,
            nodeState: m.nodeState,
            isEntry: m.isEntry,
            isCycle: m.isCycle,
            isUnscanned: m.isUnscanned,
            filePath: m.filePath,
          });
        });

        cursorY += box.h + FM_GROUP_GAP_Y;
        if (gy + box.h > maxBottom) maxBottom = gy + box.h;
      }

      cursorX += stageMaxW + FM_STAGE_GUTTER_X;
    }

    const totalW = Math.max(1, cursorX - FM_STAGE_GUTTER_X - CANVAS_ORIGIN_X);
    const totalH = Math.max(1, maxBottom - CANVAS_ORIGIN_Y);
    return {
      groupsOut,
      nodesOut,
      aspect: totalW / totalH,
    };
  };

  let best = measureGeometry(colsByGroup);
  let bestErr = Math.abs(best.aspect - targetAspectRatio);
  const workingCols = new Map(colsByGroup);

  for (let iter = 0; iter < 3; iter += 1) {
    if (
      best.aspect >= targetAspectRatio * 0.8 &&
      best.aspect <= targetAspectRatio * 1.2
    ) {
      break;
    }
    let changed = false;
    if (best.aspect < targetAspectRatio * 0.8) {
      // Too tall: widen the tallest group with cols < 3
      const tallest = [...best.groupsOut]
        .filter((g) => (workingCols.get(g.id) ?? 1) < 3 && (g.fileCount ?? 0) > (workingCols.get(g.id) ?? 1))
        .sort((a, b) => b.height - a.height)[0];
      if (tallest) {
        workingCols.set(tallest.id, (workingCols.get(tallest.id) ?? 1) + 1);
        changed = true;
      }
    } else if (best.aspect > targetAspectRatio * 1.2) {
      // Too wide: narrow the widest group with cols > 1
      const widest = [...best.groupsOut]
        .filter((g) => (workingCols.get(g.id) ?? 1) > 1)
        .sort((a, b) => b.width - a.width)[0];
      if (widest) {
        workingCols.set(widest.id, (workingCols.get(widest.id) ?? 2) - 1);
        changed = true;
      }
    }
    if (!changed) break;
    const candidate = measureGeometry(workingCols);
    const err = Math.abs(candidate.aspect - targetAspectRatio);
    if (err < bestErr) {
      best = candidate;
      bestErr = err;
    }
  }

  const nodeById = new Map(best.nodesOut.map((n) => [n.id, n]));
  const groupById = new Map(best.groupsOut.map((g) => [g.id, g]));

  // Route edges strictly through open horizontal row gaps and >= 88px vertical stage gutters
  // so no arrow ever crosses over any node card (bundled or direct).
  const bundledPairs = new Map<string, RawLayoutEdge[]>();
  const directEdges: RawLayoutEdge[] = [];

  for (const e of validEdges) {
    const sg = groupByNodeId.get(e.source);
    const tg = groupByNodeId.get(e.target);
    if (bundleFolderEdges && sg && tg && sg !== tg) {
      const pairKey = `${sg}::${tg}`;
      const list = bundledPairs.get(pairKey) ?? [];
      list.push(e);
      bundledPairs.set(pairKey, list);
    } else {
      directEdges.push(e);
    }
  }

  const edgesToRoute: RawLayoutEdge[] = [...directEdges];

  for (const [pairKey, list] of bundledPairs) {
    const rep = list[0];
    const sg = groupById.get(groupByNodeId.get(rep.source) ?? "");
    const tg = groupById.get(groupByNodeId.get(rep.target) ?? "");
    const forward = (sg?.x ?? 0) <= (tg?.x ?? 0);

    // Pick boundary-facing source/target representatives from the bundle when possible
    // so trunks exit cleanly into the vertical stage gutter.
    const sortedSrc = [...list]
      .map((item) => nodeById.get(item.source))
      .filter((n): n is ExplorerNode => Boolean(n))
      .sort((a, b) => (forward ? b.x - a.x : a.x - b.x));
    const sortedTgt = [...list]
      .map((item) => nodeById.get(item.target))
      .filter((n): n is ExplorerNode => Boolean(n))
      .sort((a, b) => (forward ? a.x - b.x : b.x - a.x));

    const src = sortedSrc[0] ?? nodeById.get(rep.source);
    const tgt = sortedTgt[0] ?? nodeById.get(rep.target);
    if (!src || !tgt) continue;

    const countLabel =
      list.length === 1 ? rep.label ?? "1 import" : `${list.length} imports`;

    edgesToRoute.push({
      id: `bundle::${pairKey}`,
      source: src.id,
      target: tgt.id,
      kind: rep.kind,
      label: countLabel,
      isCycle: list.some((item) => item.isCycle),
      alwaysShowVerb: false,
    });
  }

  const finalEdges = routeExplorerEdges(best.nodesOut, edgesToRoute);

  const groupSummaries: ExplorerGroupSummary[] = best.groupsOut.map((g) => {
    const members = best.nodesOut
      .filter((n) => n.groupId === g.id)
      .sort((a, b) => (b.fanInCount ?? 0) - (a.fanInCount ?? 0));
    const topFiles = members.slice(0, 3).map((m) =>
      m.titlePrefix ? `${m.titlePrefix}${m.title}` : m.title,
    );
    const roles = Array.from(
      new Set(members.map((m) => m.roleTag).filter((r): r is string => Boolean(r))),
    );
    return {
      id: g.id,
      label: g.label,
      fileCount: members.length,
      topFiles,
      roleSummary:
        roles.length > 0
          ? `${roles.slice(0, 3).join(", ")} modules`
          : "Repository modules",
      x: g.x,
      y: g.y,
      width: g.width,
      height: g.height,
    };
  });

  return {
    nodes: best.nodesOut,
    edges: finalEdges,
    groups: best.groupsOut,
    unconnectedNodes,
    groupSummaries,
  };
};
