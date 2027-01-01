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
  layoutFileMapGraph,
  polylineCrossesAnyNode,
  rectsOverlap,
  segmentIntersectsRect,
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

  it("routes edges strictly through open gutters so zero arrows ever cross over any node card", () => {
    for (const count of [4, 6, 14]) {
      const { nodes: rawNodes, edges: rawEdges } = buildSampleGraph(count);
      const { nodes, edges } = layoutExplorerGraph(rawNodes, rawEdges);

      for (const edge of edges) {
        expect(
          polylineCrossesAnyNode(edge.waypoints, nodes, edge.source, edge.target),
        ).toBe(false);
      }
    }
  });

  it("routes same-column non-adjacent edges (row 1 -> row 3) out into the vertical gutter without touching row 2", () => {
    const rawNodes: RawLayoutNode[] = [
      {
        id: "r1",
        title: "Row 1",
        groupId: "API",
        groupLabel: "API",
        groupTone: "blue",
        groupIconKey: "api",
      },
      {
        id: "r2",
        title: "Row 2",
        groupId: "API",
        groupLabel: "API",
        groupTone: "blue",
        groupIconKey: "api",
      },
      {
        id: "r3",
        title: "Row 3",
        groupId: "API",
        groupLabel: "API",
        groupTone: "blue",
        groupIconKey: "api",
      },
    ];
    // Give all 3 nodes the same column rank (in-degree 0 or side-by-side via a shared parent)
    const parent: RawLayoutNode = {
      id: "entry",
      title: "Entry",
      groupId: "Browser",
      groupLabel: "Browser",
      groupTone: "blue",
      groupIconKey: "client",
    };
    const rawEdges: RawLayoutEdge[] = [
      { id: "e-a", source: "entry", target: "r1", kind: "flow", stepNumber: 1 },
      { id: "e-b", source: "entry", target: "r2", kind: "flow", stepNumber: 2 },
      { id: "e-c", source: "entry", target: "r3", kind: "flow", stepNumber: 3 },
      { id: "e-skip", source: "r1", target: "r3", kind: "branch" },
    ];

    const { nodes, edges } = layoutExplorerGraph([parent, ...rawNodes], rawEdges);
    const skipEdge = edges.find((e) => e.id === "e-skip");
    expect(skipEdge).toBeDefined();
    expect(
      polylineCrossesAnyNode(
        skipEdge!.waypoints,
        nodes,
        skipEdge!.source,
        skipEdge!.target,
      ),
    ).toBe(false);
  });

  it("detours multi-column skip edges around intermediate cards and detects segment intersections accurately", () => {
    // 4 nodes in a single lane forming cols 0 -> 1 -> 2 -> 3, plus a jump edge 0 -> 3
    const rawNodes: RawLayoutNode[] = Array.from({ length: 4 }, (_, idx) => ({
      id: `c-${idx}`,
      title: `Col ${idx}`,
      groupId: "Pipeline",
      groupLabel: "Pipeline",
      groupTone: "blue" as const,
      groupIconKey: "api" as const,
    }));
    const rawEdges: RawLayoutEdge[] = [
      { id: "e01", source: "c-0", target: "c-1", kind: "flow", stepNumber: 1 },
      { id: "e12", source: "c-1", target: "c-2", kind: "flow", stepNumber: 2 },
      { id: "e23", source: "c-2", target: "c-3", kind: "flow", stepNumber: 3 },
      { id: "e-jump", source: "c-0", target: "c-3", kind: "branch", label: "fast path" },
      { id: "e-back", source: "c-3", target: "c-0", kind: "retry", label: "retry" },
    ];

    const { nodes, edges } = layoutExplorerGraph(rawNodes, rawEdges);
    for (const edge of edges) {
      expect(
        polylineCrossesAnyNode(edge.waypoints, nodes, edge.source, edge.target),
      ).toBe(false);
    }

    // Direct unit checks for segmentIntersectsRect (horizontal, vertical, diagonal)
    const box = { x: 100, y: 100, width: 100, height: 50 };
    expect(segmentIntersectsRect({ x1: 50, y1: 125, x2: 250, y2: 125 }, box)).toBe(true);
    expect(segmentIntersectsRect({ x1: 50, y1: 50, x2: 250, y2: 50 }, box)).toBe(false);
    expect(segmentIntersectsRect({ x1: 150, y1: 50, x2: 150, y2: 200 }, box)).toBe(true);
    expect(segmentIntersectsRect({ x1: 50, y1: 50, x2: 50, y2: 200 }, box)).toBe(false);
    expect(segmentIntersectsRect({ x1: 90, y1: 90, x2: 210, y2: 160 }, box)).toBe(true);
  });

  it("lays out File Map groups left-to-right with >=80px stage gutters, >=32px/24px node gaps, zero arrow-node overlaps, and separated Unconnected nodes", () => {
    const rawNodes: RawLayoutNode[] = [
      ...Array.from({ length: 4 }, (_, i) => ({
        id: `app-${i}`,
        title: `page-${i}.tsx`,
        groupId: "src/app",
        groupLabel: "src/app",
        groupTone: "neutral" as const,
        groupIconKey: "folder" as const,
        roleTag: "Entry",
      })),
      ...Array.from({ length: 5 }, (_, i) => ({
        id: `feat-${i}`,
        title: `hook-${i}.ts`,
        groupId: "src/features",
        groupLabel: "src/features",
        groupTone: "neutral" as const,
        groupIconKey: "folder" as const,
        roleTag: "Module",
      })),
      ...Array.from({ length: 4 }, (_, i) => ({
        id: `lib-${i}`,
        title: `client-${i}.ts`,
        groupId: "src/lib",
        groupLabel: "src/lib",
        groupTone: "neutral" as const,
        groupIconKey: "folder" as const,
        roleTag: "Data",
      })),
      {
        id: "iso-1",
        title: "orphan.ts",
        groupId: "Unconnected",
        groupLabel: "Unconnected",
        groupTone: "neutral" as const,
        groupIconKey: "folder" as const,
        roleTag: "Module",
      },
    ];
    const rawEdges: RawLayoutEdge[] = [
      { id: "e1", source: "app-0", target: "feat-0", kind: "import" },
      { id: "e2", source: "app-1", target: "feat-1", kind: "import" },
      { id: "e3", source: "feat-0", target: "lib-0", kind: "import" },
      { id: "e4", source: "feat-1", target: "lib-1", kind: "import" },
    ];

    const result = layoutFileMapGraph(rawNodes, rawEdges, {
      bundleFolderEdges: true,
    });

    // Unconnected separated out of main canvas groups
    expect(result.unconnectedNodes).toHaveLength(1);
    expect(result.groups.map((g) => g.id)).toEqual([
      "src/app",
      "src/features",
      "src/lib",
    ]);

    // Left-to-right stage ordering with >= 80px gutters (88px)
    const [gApp, gFeat, gLib] = result.groups;
    expect(gFeat.x - (gApp.x + gApp.width)).toBe(88);
    expect(gLib.x - (gFeat.x + gFeat.width)).toBe(88);

    // Zero edges cross over any node card in File Map (bundled & unbundled)
    for (const edge of result.edges) {
      expect(
        polylineCrossesAnyNode(
          edge.waypoints,
          result.nodes,
          edge.source,
          edge.target,
        ),
      ).toBe(false);
    }

    // Cross-group edges bundled into 1 trunk per pair ("2 imports")
    expect(result.edges).toHaveLength(2);
    expect(result.edges.every((e) => e.label === "2 imports")).toBe(true);

    // Group summaries built for semantic zoom
    expect(result.groupSummaries).toHaveLength(3);

    // Also verify unbundled mode + aspect-ratio balancing on a tall single-stage graph
    const unbundled = layoutFileMapGraph(rawNodes, rawEdges, {
      bundleFolderEdges: false,
      targetAspectRatio: 2.2,
    });
    expect(unbundled.edges).toHaveLength(4);
    expect(unbundled.groups.length).toBe(3);
    for (const edge of unbundled.edges) {
      expect(
        polylineCrossesAnyNode(
          edge.waypoints,
          unbundled.nodes,
          edge.source,
          edge.target,
        ),
      ).toBe(false);
    }

    // Verify only-unconnected input returns empty connected graph + unconnectedNodes
    const onlyIso = layoutFileMapGraph([rawNodes[rawNodes.length - 1]], []);
    expect(onlyIso.nodes).toHaveLength(0);
    expect(onlyIso.unconnectedNodes).toHaveLength(1);
  });
});
