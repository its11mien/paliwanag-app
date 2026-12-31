import { describe, expect, it } from "vitest";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import type { DataFlowNodeItem } from "@/lib/types/notes.types";
import { buildFlowEdges } from "./dataFlowDiagram.utils";
import {
  boxesOverlap,
  DATA_FLOW_NODE_HEIGHT,
  DATA_FLOW_NODE_WIDTH,
  DATA_FLOW_PILL_SIZE,
  exportGraphAsMermaid,
  extractJobLifecycle,
  getNodeLane,
  MAX_DATA_FLOW_NODES,
  normalizeDataFlowStories,
  sortDataFlowNodesTopologically,
  validateAndLayoutDataFlow,
} from "./dataFlowLayout.utils";

const buildManyNodes = (count: number): DataFlowNodeItem[] =>
  Array.from({ length: count }, (_, idx) => ({
    id: `node-${idx + 1}`,
    title: `Service Node ${idx + 1}`,
    kind: idx === 0 ? "client" : idx % 3 === 0 ? "database" : "api",
    summary: `Stage ${idx + 1}`,
    explanation: `Stage ${idx + 1} explanation`,
    interviewTakeaway: `Stage ${idx + 1} takeaway`,
    tag: "found_in_code",
  }));

describe("dataFlowLayout.utils", () => {
  it("returns null for invalid graphs with fewer than 3 nodes or zero valid edges", () => {
    expect(
      validateAndLayoutDataFlow(
        [
          {
            id: "a",
            title: "A",
            summary: "A",
            explanation: "A",
            interviewTakeaway: "A",
          },
          {
            id: "b",
            title: "B",
            summary: "B",
            explanation: "B",
            interviewTakeaway: "B",
          },
        ],
        [{ id: "e1", source: "a", target: "b" }],
      ),
    ).toBeNull();

    const orphanNodes =
      DEMO_NOTES.sections.find((s) => s.key === "data_flow")?.dataFlow?.nodes ??
      [];
    expect(
      validateAndLayoutDataFlow(orphanNodes, [
        { id: "bad", source: "missing-1", target: "missing-2" },
      ]),
    ).toBeNull();
  });

  it("auto-lays out typical 4-node graph with computed coordinates and lanes", () => {
    const graph = DEMO_NOTES.sections.find((s) => s.key === "data_flow")
      ?.dataFlow;
    expect(graph).toBeDefined();

    const layout = validateAndLayoutDataFlow(
      graph?.nodes ?? [],
      graph?.edges ?? [],
    );
    expect(layout).not.toBeNull();
    expect(layout?.nodes).toHaveLength(4);
    expect(layout?.collapsedCount).toBe(0);
    expect(layout?.nodes[0].position?.x).toBeLessThan(
      layout?.nodes[1].position?.x ?? 0,
    );
  });

  it("collapses graphs exceeding 14 nodes into 13 nodes plus a +N more node", () => {
    const nodes = buildManyNodes(16);
    const edges = nodes.slice(0, -1).map((node, idx) => ({
      id: `e-${idx + 1}`,
      source: node.id,
      target: nodes[idx + 1].id,
      label: `step ${idx + 1}`,
    }));

    const layout = validateAndLayoutDataFlow(nodes, edges);
    expect(layout).not.toBeNull();
    expect(layout?.nodes).toHaveLength(MAX_DATA_FLOW_NODES);
    expect(layout?.collapsedCount).toBe(3);
    expect(layout?.nodes[MAX_DATA_FLOW_NODES - 1].title).toBe("+3 more");
  });

  it("exports a valid Mermaid flowchart string", () => {
    const graph = DEMO_NOTES.sections.find((s) => s.key === "data_flow")
      ?.dataFlow;
    const mermaid = exportGraphAsMermaid(
      graph?.nodes ?? [],
      graph?.edges ?? [],
    );
    expect(mermaid).toContain("flowchart LR");
    expect(mermaid).toContain("POST /jobs");
  });

  it("normalizes flows[] including missing plain fields and falls back cleanly from legacy nodes/edges", () => {
    const demoFlow = DEMO_NOTES.sections.find((s) => s.key === "data_flow")
      ?.dataFlow;
    const stories = normalizeDataFlowStories(demoFlow);
    expect(stories.length).toBeGreaterThanOrEqual(1);
    expect(stories[0].title).toBe("How a job gets in");
    expect(stories[0].steps[0].dataOut).toBeDefined();

    // Missing `plain` derives cleanly from `technical`
    const partialStories = normalizeDataFlowStories({
      nodes: demoFlow?.nodes ?? [],
      edges: demoFlow?.edges ?? [],
      flows: [
        {
          id: "f1",
          title: "Partial flow",
          nodes: demoFlow?.nodes ?? [],
          edges: demoFlow?.edges ?? [],
          steps: [
            {
              title: "Only technical",
              technical: "Runs SQL transaction. Commits row.",
              node: "enqueue-api",
            },
          ],
        },
      ],
    });
    expect(partialStories[0].steps[0].plain.length).toBeGreaterThan(0);
    expect(partialStories[0].steps[0].dataIn).toBeUndefined();
  });

  it("sorts out-of-order nodes topologically from entry to output", () => {
    const unorderedNodes = [
      {
        id: "db",
        title: "Storage",
        kind: "database" as const,
        summary: "Writes row",
        explanation: "Writes row",
        interviewTakeaway: "Durable",
      },
      {
        id: "entry",
        title: "Entry",
        kind: "client" as const,
        summary: "Sends payload",
        explanation: "Sends payload",
        interviewTakeaway: "Entry",
      },
      {
        id: "api",
        title: "Validate",
        kind: "api" as const,
        summary: "Validates schema",
        explanation: "Validates schema",
        interviewTakeaway: "Safe",
      },
    ];
    const edges = [
      { id: "e1", source: "entry", target: "api", label: "HTTP POST" },
      { id: "e2", source: "api", target: "db", label: "SQL INSERT" },
    ];

    const sorted = sortDataFlowNodesTopologically(unorderedNodes, edges);
    expect(sorted.map((n) => n.id)).toEqual(["entry", "api", "db"]);
  });

  it("guarantees zero bounding-box overlaps between nodes and numbered edge pills for 3, 6, and 14 nodes", () => {
    const kinds = ["client", "api", "database", "worker", "service"] as const;

    for (const count of [3, 6, 14]) {
      const nodes = Array.from({ length: count }, (_, idx) => ({
        id: `n-${idx + 1}`,
        title: `Node ${idx + 1}`,
        kind: kinds[idx % kinds.length],
        summary: `Stage ${idx + 1}`,
        explanation: `Stage ${idx + 1}`,
        interviewTakeaway: `Stage ${idx + 1}`,
      }));
      const edges = Array.from({ length: count - 1 }, (_, idx) => ({
        id: `e-${idx + 1}`,
        source: `n-${idx + 1}`,
        target: `n-${idx + 2}`,
        label: `step ${idx + 1}`,
      }));

      const layout = validateAndLayoutDataFlow(nodes, edges);
      expect(layout).not.toBeNull();
      if (!layout) {
        continue;
      }

      const nodeBoxes = layout.nodes.map((node) => ({
        x: node.position?.x ?? 0,
        y: node.position?.y ?? 0,
        width: DATA_FLOW_NODE_WIDTH,
        height: DATA_FLOW_NODE_HEIGHT,
      }));
      const pillBoxes = layout.edgePills.map((pill) => ({
        x: pill.x - DATA_FLOW_PILL_SIZE / 2,
        y: pill.y - DATA_FLOW_PILL_SIZE / 2,
        width: DATA_FLOW_PILL_SIZE,
        height: DATA_FLOW_PILL_SIZE,
      }));

      // Node vs node
      for (let i = 0; i < nodeBoxes.length; i += 1) {
        for (let j = i + 1; j < nodeBoxes.length; j += 1) {
          expect(boxesOverlap(nodeBoxes[i], nodeBoxes[j])).toBe(false);
        }
      }

      // Pill vs node
      for (const pillBox of pillBoxes) {
        for (const nodeBox of nodeBoxes) {
          expect(boxesOverlap(pillBox, nodeBox)).toBe(false);
        }
      }

      // Pill vs pill
      for (let i = 0; i < pillBoxes.length; i += 1) {
        for (let j = i + 1; j < pillBoxes.length; j += 1) {
          expect(boxesOverlap(pillBoxes[i], pillBoxes[j])).toBe(false);
        }
      }
    }
  });

  it("classifies normal, active, retry, and 429/Blocked hard-error edges in buildFlowEdges", () => {
    const built = buildFlowEdges(
      [
        { id: "e1", source: "a", target: "b", label: "POST /jobs" },
        { id: "e2", source: "b", target: "c", label: "Retry / DLQ" },
        { id: "e3", source: "b", target: "d", label: "429 rate limit" },
        { id: "e4", source: "b", target: "e", label: "Secret blocked" },
      ],
      new Set(["e1"]),
    );

    expect(built[0].data).toMatchObject({ stepNumber: 1, isActive: true, failureKind: undefined });
    expect(built[1].data).toMatchObject({ stepNumber: 2, failureKind: "retry" });
    expect(built[2].data).toMatchObject({ stepNumber: 3, failureKind: "error", errorTag: "429" });
    expect(built[3].data).toMatchObject({ stepNumber: 4, failureKind: "error", errorTag: "Blocked" });
  });

  it("derives lanes from actual node kinds and extracts job lifecycle only when status values exist", () => {
    expect(getNodeLane("client")).toBe("Browser UI");
    expect(getNodeLane("api")).toBe("API");
    expect(getNodeLane("database", { title: "Postgres Queue" })).toBe("Postgres");
    expect(getNodeLane("database", { title: "Redis Cache" })).toBe("Datastore");
    expect(getNodeLane("worker")).toBe("Worker");
    expect(getNodeLane("service")).toBe("External API");
    expect(getNodeLane(undefined)).toBe("API");

    const demoFlow = DEMO_NOTES.sections.find((s) => s.key === "data_flow")?.dataFlow;
    const stories = normalizeDataFlowStories(demoFlow);
    const lifecycle = extractJobLifecycle(stories[0].nodes, stories[0].steps);
    expect(lifecycle?.happyStates).toEqual(["pending", "processing", "completed"]);
    expect(lifecycle?.retryTarget).toBe("pending");
    expect(lifecycle?.terminalFailure).toBe("dead");

    // No status values -> returns null so strip stays hidden
    expect(extractJobLifecycle([], [])).toBeNull();
  });
});
