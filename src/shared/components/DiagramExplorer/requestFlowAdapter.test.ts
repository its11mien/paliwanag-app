import { describe, expect, it } from "vitest";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { buildRequestFlowAdapter } from "./requestFlowAdapter";
import type { ExplorerInputData, ExplorerViewOptions } from "./explorer.types";

const defaultOptions: ExplorerViewOptions = {
  readingLevel: "simple",
  showFailurePaths: true,
  showLegend: false,
  groupBy: "folder",
  showNotScanned: true,
  bundleFolderEdges: true,
  mostImportedLens: false,
  fileMapListView: false,
};

describe("requestFlowAdapter", () => {
  it("keeps multi-node graph with numbered main steps and marks unverified edges as Inferred instead of collapsing", () => {
    const input: ExplorerInputData = {
      repoKey: "its11mien/paliwanag-app::head",
      repoFiles: DEMO_REPO.highSignalFiles,
      dataFlow: {
        lanes: ["Browser", "Pipeline", "AI"],
        nodes: [
          {
            id: "n1",
            title: "Repo Input",
            lane: "Browser",
            kind: "ui",
            summary: "Accepts GitHub URL",
            explanation: "Accepts GitHub URL",
            interviewTakeaway: "",
            fileRef: "0",
            tag: "found_in_code",
          },
          {
            id: "n2",
            title: "Static Filter",
            lane: "Pipeline",
            kind: "logic",
            summary: "Filters noise",
            explanation: "Filters noise",
            interviewTakeaway: "",
            fileRef: "worker.ts",
            tag: "found_in_code",
          },
          {
            id: "n3",
            title: "Secret Redaction",
            lane: "Pipeline",
            kind: "logic",
            summary: "Redacts keys",
            explanation: "Redacts keys",
            interviewTakeaway: "",
            tag: "inferred",
          },
          {
            id: "n4",
            title: "Gemini Synthesis",
            lane: "AI",
            kind: "external",
            summary: "Generates notes",
            explanation: "Generates notes",
            interviewTakeaway: "",
            tag: "inferred",
          },
        ],
        edges: [
          {
            id: "e1",
            source: "n1",
            target: "n2",
            label: "scans tree",
            edgeType: "main",
            verified: true,
          },
          {
            id: "e2",
            source: "n2",
            target: "n3",
            label: "redacts tokens",
            edgeType: "main",
            verified: false,
          },
          {
            id: "e3",
            source: "n3",
            target: "n4",
            label: "sends prompt",
            edgeType: "main",
            verified: true,
          },
        ],
      },
    };

    const output = buildRequestFlowAdapter(
      input,
      defaultOptions,
      new Set(DEMO_REPO.highSignalFiles.map((f) => f.path)),
    );

    expect(output.fallbackList).toBeUndefined();
    expect(output.nodes).toHaveLength(4);
    expect(output.edges).toHaveLength(3);

    // Stringified numeric index and unique suffix resolved cleanly
    expect(output.nodes[0].filePath).toBe(DEMO_REPO.highSignalFiles[0].path);
    expect(output.nodes[1].filePath).toBe("src/queue/worker.ts");

    // Main-path edges retain numbered step badges 1, 2, 3
    expect(output.edges.map((e) => e.stepNumber)).toEqual([1, 2, 3]);

    // Edge whose quote failed verification stays in graph as "inferred" (dotted)
    expect(output.edges[1].kind).toBe("inferred");
    expect(output.edges[1].isInferred).toBe(true);
    expect(output.legend.some((item) => item.id === "inferred")).toBe(true);
  });

  it("handles case-insensitive refs, out-of-range numeric refs, failure-path filtering, and legacy lane fallback", () => {
    const input: ExplorerInputData = {
      repoKey: "acme/service::main",
      repoUrl: "https://github.com/acme/service/",
      defaultBranch: "main",
      repoFiles: DEMO_REPO.highSignalFiles,
      dataFlow: {
        nodes: [
          {
            id: "n-untitled",
            title: "   ",
            kind: "logic",
            summary: "Should be dropped",
            explanation: "",
            interviewTakeaway: "",
          },
          {
            id: "n1",
            title: "API Entry",
            kind: "api",
            summary: "Ingests payload",
            explanation: "Ingests payload",
            interviewTakeaway: "",
            fileRef: "SRC/API/ENQUEUE.TS",
            tag: "found_in_code",
          },
          {
            id: "n2",
            title: "Worker",
            kind: "worker",
            summary: "Runs job",
            explanation: "Runs job",
            interviewTakeaway: "",
            fileRef: "99",
            tag: "found_in_code",
          },
          {
            id: "n3",
            title: "Dead Letter",
            kind: "retry",
            summary: "Handles failure",
            explanation: "Handles failure",
            interviewTakeaway: "",
            fileRef: "src/unknown/missing.ts",
            tag: "inferred",
          },
        ],
        edges: [
          {
            id: "e1",
            source: "n1",
            target: "n2",
            label: "enqueues",
            edgeType: "main",
            verified: true,
          },
          {
            id: "e-err",
            source: "n2",
            target: "n3",
            label: "429 rate limited",
            edgeType: "error",
            verified: true,
          },
        ],
      },
    };

    // With showFailurePaths: false, error edge is hidden while main path stays intact
    const noFailure = buildRequestFlowAdapter(
      input,
      { ...defaultOptions, showFailurePaths: false },
      new Set(),
    );
    expect(noFailure.fallbackList).toBeUndefined();
    expect(noFailure.nodes.map((n) => n.id)).toEqual(["n1", "n2", "n3"]);
    expect(noFailure.nodes[0].filePath).toBe("src/api/enqueue.ts");
    expect(noFailure.nodes[1].filePath).toBeUndefined();
    expect(noFailure.edges).toHaveLength(1);

    // With showFailurePaths: true, error edge gets "429" errorTag
    const withFailure = buildRequestFlowAdapter(
      input,
      { ...defaultOptions, showFailurePaths: true },
      new Set(),
    );
    const errEdge = withFailure.edges.find((e) => e.id === "e-err");
    expect(errEdge?.kind).toBe("error");
    expect(errEdge?.errorTag).toBe("429");
    expect(withFailure.nodeDetails.n1.githubUrl).toContain(
      "https://github.com/acme/service/blob/main/src/api/enqueue.ts",
    );
  });
});
