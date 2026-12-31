import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FileMapGraph } from "@/lib/github/fileMap.github";
import { FileMapDiagram } from "./FileMapDiagram";

const fitViewMock = vi.fn();

vi.mock("@xyflow/react", () => ({
  Background: () => null,
  BackgroundVariant: { Dots: "dots" },
  Controls: () => <div data-testid="file-map-controls" />,
  MarkerType: { ArrowClosed: "arrowclosed" },
  ReactFlowProvider: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  useNodesInitialized: () => true,
  useReactFlow: () => ({ fitView: fitViewMock }),
  ReactFlow: ({
    nodes,
    edges,
    onNodeClick,
    onEdgeMouseEnter,
    onEdgeMouseLeave,
  }: {
    nodes: Array<{ id: string; data: { label: React.ReactNode } }>;
    edges: Array<{ id: string; label?: string }>;
    onNodeClick?: (event: unknown, node: { id: string }) => void;
    onEdgeMouseEnter?: (event: unknown, edge: { id: string }) => void;
    onEdgeMouseLeave?: () => void;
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
        <button
          key={edge.id}
          type="button"
          data-testid={`edge-${edge.id}`}
          onMouseEnter={() => onEdgeMouseEnter?.({}, { id: edge.id })}
          onMouseLeave={() => onEdgeMouseLeave?.()}
        >
          {edge.label ?? edge.id}
        </button>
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

    // Edge relationship appears cleanly on hover without overlapping inline labels
    fireEvent.mouseEnter(screen.getByTestId("edge-e1"));
    expect(screen.getByText("shares table: jobs")).toBeInTheDocument();
    fireEvent.mouseEnter(screen.getByTestId("edge-e2"));
    expect(screen.getByText("circular import")).toBeInTheDocument();
    fireEvent.mouseEnter(screen.getByTestId("edge-e3"));
    expect(screen.getByText("type-only import")).toBeInTheDocument();
    fireEvent.mouseEnter(screen.getByTestId("edge-e4"));
    expect(screen.getByText("dynamic import")).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("edge-e4"));

    // Reset view and Open full view controls work (including Esc to close)
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(fitViewMock).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Open full view" }));
    expect(
      screen.getByRole("dialog", { name: "Full view file import map" }),
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: "Full view file import map" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("not scanned")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /enqueue\.ts/i }));
    expect(onSelectFile).toHaveBeenCalledWith("src/api/enqueue.ts");

    // Clicking an unscanned file does not fire onSelectFile
    fireEvent.click(screen.getByRole("button", { name: /missing\.ts/i }));
    expect(onSelectFile).toHaveBeenCalledTimes(1);
  });
});
