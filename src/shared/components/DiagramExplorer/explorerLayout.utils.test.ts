import { describe, expect, it } from "vitest";
import {
  computeCollinearOverlapLength,
  computeFittedViewportMetrics,
  computeHoverTrace,
  EXPLORER_MIN_EDGE_LENGTH,
  EXPLORER_PILL_SIZE,
  findShortestPath,
  getPolylineLength,
  getPolylineSegments,
  isRectInside,
  layoutExplorerGraph,
  rectsOverlap,
} from "./explorerLayout.utils";
import type { RawLayoutEdge, RawLayoutNode } from "./explorerLayout.utils";

const buildSampleGraph = (
  count: number,
): { nodes: RawLayoutNode[]; edges: RawLayoutEdge[] } => {
  const lanes = [
    { id: "API", label: "API", tone: "blue" as const, iconKey: "api" as const },
    {
      id: "Postgres",
      label: "Postgres",
      tone: "emerald" as const,
      iconKey: "database" as const,
    },
    {
      id: "Worker",
      label: "Worker",
      tone: "amber" as const,
      iconKey: "worker" as const,
    },
  ];
  const nodes: RawLayoutNode[] = Array.from({ length: count }, (_, idx) => {
    const lane = lanes[idx % lanes.length];
    return {
      id: `n-${idx + 1}`,
      title: `Stage ${idx + 1}`,
      subtitle: lane.label,
      groupId: lane.id,
      groupLabel: lane.label,
      groupTone: lane.tone,
      groupIconKey: lane.iconKey,
      stepNumber: idx + 1,
    };
  });
  const edges: RawLayoutEdge[] = [];
  for (let i = 0; i < count - 1; i += 1) {
    edges.push({
      id: `e-${i + 1}`,
      source: `n-${i + 1}`,
      target: `n-${i + 2}`,
      kind: "flow",
      stepNumber: i + 1,
      label: `step ${i + 1}`,
    });
  }
  if (count >= 4) {
    // Add a retry back-edge to exercise channel separation and pill collision avoidance
    edges.push({
      id: "e-retry",
      source: `n-${count}`,
      target: "n-2",
      kind: "retry",
      stepNumber: count,
      label: "retry backoff",
    });
  }
  return { nodes, edges };
};

describe("explorerLayout.utils", () => {
  it("places every node strictly inside its own canvas lane bounding box", () => {
    for (const count of [3, 4, 6, 14]) {
      const { nodes: rawNodes, edges: rawEdges } = buildSampleGraph(count);
      const { nodes, groups } = layoutExplorerGraph(rawNodes, rawEdges);
      const groupById = new Map(groups.map((g) => [g.id, g]));

      for (const node of nodes) {
        const lane = groupById.get(node.groupId);
        expect(lane).toBeDefined();
        if (!lane) continue;
        expect(
          isRectInside(
            { x: node.x, y: node.y, width: node.width, height: node.height },
            { x: lane.x, y: lane.y, width: lane.width, height: lane.height },
          ),
        ).toBe(true);
      }
    }
  });

  it("routes edges orthogonally so no two edges share a collinear segment longer than 12px", () => {
    const { nodes: rawNodes, edges: rawEdges } = buildSampleGraph(6);
    const { edges } = layoutExplorerGraph(rawNodes, rawEdges);

    for (let i = 0; i < edges.length; i += 1) {
      const segsA = getPolylineSegments(edges[i].waypoints);
      expect(getPolylineLength(edges[i].waypoints)).toBeGreaterThanOrEqual(
        EXPLORER_MIN_EDGE_LENGTH,
      );
      for (let j = i + 1; j < edges.length; j += 1) {
        const segsB = getPolylineSegments(edges[j].waypoints);
        for (const a of segsA) {
          for (const b of segsB) {
            expect(computeCollinearOverlapLength(a, b)).toBeLessThanOrEqual(12);
          }
        }
      }
    }
  });

  it("places pills without overlapping any node, arrowhead, or other pill", () => {
    const { nodes: rawNodes, edges: rawEdges } = buildSampleGraph(6);
    const { nodes, edges } = layoutExplorerGraph(rawNodes, rawEdges);
    const nodeBoxes = nodes.map((n) => ({
      x: n.x,
      y: n.y,
      width: n.width,
      height: n.height,
    }));
    const arrowBoxes = edges.map((e) => {
      const end = e.waypoints[e.waypoints.length - 1];
      return { x: end.x - 14, y: end.y - 14, width: 28, height: 28 };
    });

    const pillBoxes = edges
      .filter((e) => Boolean(e.pill))
      .map((e) => ({
        x: e.pill!.x - EXPLORER_PILL_SIZE / 2,
        y: e.pill!.y - EXPLORER_PILL_SIZE / 2,
        width: EXPLORER_PILL_SIZE,
        height: EXPLORER_PILL_SIZE,
      }));

    for (let i = 0; i < pillBoxes.length; i += 1) {
      for (const nb of nodeBoxes) {
        expect(rectsOverlap(pillBoxes[i], nb, 0)).toBe(false);
      }
      for (const ab of arrowBoxes) {
        expect(rectsOverlap(pillBoxes[i], ab, 0)).toBe(false);
      }
      for (let j = i + 1; j < pillBoxes.length; j += 1) {
        expect(rectsOverlap(pillBoxes[i], pillBoxes[j], 0)).toBe(false);
      }
    }
  });

  it("fills >= 65% of full-view width for 3, 4, 6, and 14 nodes at 1920x1080", () => {
    for (const count of [3, 4, 6, 14]) {
      const { nodes: rawNodes, edges: rawEdges } = buildSampleGraph(count);
      const { nodes, groups } = layoutExplorerGraph(rawNodes, rawEdges);
      const metrics = computeFittedViewportMetrics(groups, nodes, 1920, 960, 0.12, 1.6);
      expect(metrics.widthFillRatio).toBeGreaterThanOrEqual(0.65);
    }
  });

  it("computes hover traces and shortest path between nodes", () => {
    const { nodes: rawNodes, edges: rawEdges } = buildSampleGraph(4);
    const { edges } = layoutExplorerGraph(rawNodes, rawEdges);

    const trace = computeHoverTrace(edges, "n-2");
    expect(trace.nodeIds.has("n-1")).toBe(true);
    expect(trace.nodeIds.has("n-2")).toBe(true);
    expect(trace.nodeIds.has("n-3")).toBe(true);

    const path = findShortestPath(edges, "n-1", "n-4");
    expect(path?.nodeIds).toEqual(["n-1", "n-2", "n-3", "n-4"]);
  });

  it("orders lanes by flow direction (keeping Unconnected last) and minimizes intra-lane crossings via barycenter sorting", () => {
    const rawNodes: RawLayoutNode[] = [
      {
        id: "iso",
        title: "Isolated",
        groupId: "Unconnected",
        groupLabel: "Unconnected",
        groupTone: "neutral",
        groupIconKey: "file",
      },
      {
        id: "late",
        title: "Storage Sink",
        groupId: "Store",
        groupLabel: "Store",
        groupTone: "emerald",
        groupIconKey: "database",
      },
      {
        id: "early",
        title: "Browser Entry",
        groupId: "Browser",
        groupLabel: "Browser",
        groupTone: "blue",
        groupIconKey: "client",
      },
      {
        id: "mid-to-store",
        title: "Write Handler",
        groupId: "Logic",
        groupLabel: "Logic",
        groupTone: "amber",
        groupIconKey: "api",
      },
      {
        id: "mid-to-browser",
        title: "UI Helper",
        groupId: "Logic",
        groupLabel: "Logic",
        groupTone: "amber",
        groupIconKey: "api",
      },
    ];
    const rawEdges: RawLayoutEdge[] = [
      { id: "e1", source: "early", target: "mid-to-browser", kind: "flow" },
      { id: "e2", source: "early", target: "mid-to-store", kind: "flow" },
      { id: "e3", source: "mid-to-store", target: "late", kind: "flow" },
    ];

    const { groups, nodes } = layoutExplorerGraph(rawNodes, rawEdges);
    // Flow order: Browser (rank 0) -> Logic (rank 1) -> Store (rank 2) -> Unconnected (last)
    expect(groups.map((g) => g.id)).toEqual([
      "Browser",
      "Logic",
      "Store",
      "Unconnected",
    ]);

    // Inside Logic lane, mid-to-browser (connects only to upper Browser lane) sits above mid-to-store (connects to lower Store lane)
    const uiHelper = nodes.find((n) => n.id === "mid-to-browser");
    const writeHandler = nodes.find((n) => n.id === "mid-to-store");
    expect(uiHelper && writeHandler && uiHelper.y < writeHandler.y).toBe(true);
  });
});
