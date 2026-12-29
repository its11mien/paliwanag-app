import { describe, expect, it } from "vitest";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import type { DataFlowNodeItem } from "@/lib/types/notes.types";
import {
  exportGraphAsMermaid,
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
});
