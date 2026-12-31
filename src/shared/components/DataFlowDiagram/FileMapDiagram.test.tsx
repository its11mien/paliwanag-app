import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FileMapGraph } from "@/lib/github/fileMap.github";
import { FileMapDiagram } from "./FileMapDiagram";

vi.mock("@xyflow/react", () => ({
  Background: () => null,
  BackgroundVariant: { Dots: "dots" },
  MarkerType: { ArrowClosed: "arrowclosed" },
  ReactFlowProvider: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  useNodesInitialized: () => true,
  useReactFlow: () => ({ fitView: vi.fn() }),
  ReactFlow: ({
    nodes,
    edges,
    onNodeClick,
  }: {
    nodes: Array<{ id: string; data: { label: React.ReactNode } }>;
    edges: Array<{ id: string; label?: string }>;
    onNodeClick?: (event: unknown, node: { id: string }) => void;
  }) => (
    <div data-testid="file-map-flow">
      {nodes.map((node) => (
        <button
          key={node.id}
          type="button"
          onClick={() => onNodeClick?.({}, { id: node.id })}
        >
          {node.data.label}
        </button>
      ))}
      {edges.map((edge) => (
        <span key={edge.id}>{edge.label ?? edge.id}</span>
      ))}
    </div>
  ),
}));

describe("FileMapDiagram", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders nodes, cycle badges, unscanned badges, shared table links, overflow count, and handles file clicks", () => {
    const onSelectFile = vi.fn();
    const graph: FileMapGraph = {
      nodes: [
        {
          id: "src/api/enqueue.ts",
          path: "src/api/enqueue.ts",
          label: "enqueue.ts",
          packageGroup: "api",
          isEntry: true,
          isUnscanned: false,
          isInCycle: false,
          degree: 2,
        },
        {
          id: "src/queue/worker.ts",
          path: "src/queue/worker.ts",
          label: "worker.ts",
          isEntry: true,
          isUnscanned: false,
          isInCycle: true,
          degree: 2,
        },
        {
          id: "src/missing.ts",
          path: "src/missing.ts",
          label: "missing.ts",
          isEntry: false,
          isUnscanned: true,
          isInCycle: false,
          degree: 1,
        },
      ],
      edges: [
        {
          id: "e1",
          source: "src/api/enqueue.ts",
          target: "src/queue/worker.ts",
          kind: "shares_table",
          label: "shares table: jobs",
          isCycle: false,
        },
        {
          id: "e2",
          source: "src/queue/worker.ts",
          target: "src/api/enqueue.ts",
          kind: "import",
          isCycle: true,
        },
        {
          id: "e3",
          source: "src/api/enqueue.ts",
          target: "src/missing.ts",
          kind: "type_import",
          isCycle: false,
        },
        {
          id: "e4",
          source: "src/queue/worker.ts",
          target: "src/missing.ts",
          kind: "dynamic_import",
          isCycle: false,
        },
      ],
      cycles: [["src/queue/worker.ts", "src/api/enqueue.ts", "src/queue/worker.ts"]],
      overflowCount: 3,
      hasTableLinks: true,
      isMonorepo: true,
    };

    render(<FileMapDiagram fileMap={graph} onSelectFile={onSelectFile} />);

    expect(screen.getByText(/1 circular import/i)).toBeInTheDocument();
    expect(screen.getByText(/\+3 more files/i)).toBeInTheDocument();
    expect(screen.getByText("shares table: jobs")).toBeInTheDocument();
    expect(screen.getByText("not scanned")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /enqueue\.ts/i }));
    expect(onSelectFile).toHaveBeenCalledWith("src/api/enqueue.ts");

    // Clicking an unscanned file does not fire onSelectFile
    fireEvent.click(screen.getByRole("button", { name: /missing\.ts/i }));
    expect(onSelectFile).toHaveBeenCalledTimes(1);
  });
});
