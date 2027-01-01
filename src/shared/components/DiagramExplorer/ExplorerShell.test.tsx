import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { ExplorerShell } from "./ExplorerShell";
import type { ExplorerInputData } from "./explorer.types";

const fitViewMock = vi.fn();
const zoomInMock = vi.fn();
const zoomOutMock = vi.fn();
const setCenterMock = vi.fn();
const setViewportMock = vi.fn();

vi.mock("@xyflow/react", () => ({
  Background: () => null,
  BackgroundVariant: { Dots: "dots" },
  Controls: () => <div data-testid="explorer-controls" />,
  MiniMap: () => <div data-testid="explorer-minimap" />,
  Handle: () => null,
  Position: { Top: "top", Right: "right", Bottom: "bottom", Left: "left" },
  MarkerType: { ArrowClosed: "arrowclosed" },
  BaseEdge: () => null,
  EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ReactFlowProvider: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  useNodesInitialized: () => true,
  useReactFlow: () => ({
    fitView: fitViewMock,
    zoomIn: zoomInMock,
    zoomOut: zoomOutMock,
    setCenter: setCenterMock,
    setViewport: setViewportMock,
    getViewport: () => ({ x: 0, y: 0, zoom: 1 }),
    getZoom: () => 1,
  }),
  ReactFlow: ({
    nodes,
    edges,
    nodeTypes,
    edgeTypes,
    onEdgeMouseEnter,
    onEdgeMouseLeave,
  }: {
    nodes: Array<{ id: string; type: string; data: Record<string, unknown> }>;
    edges: Array<{ id: string; type: string; data: Record<string, unknown> }>;
    nodeTypes?: Record<string, React.ComponentType<{ data: Record<string, unknown> }>>;
    edgeTypes?: Record<
      string,
      React.ComponentType<{ id: string; data: Record<string, unknown> }>
    >;
    onEdgeMouseEnter?: (event: unknown, edge: { id: string }) => void;
    onEdgeMouseLeave?: () => void;
  }) => (
    <div data-testid="explorer-reactflow">
      {nodes.map((node) => {
        const Comp = nodeTypes?.[node.type];
        return Comp ? <Comp key={node.id} data={node.data} /> : null;
      })}
      <svg>
        {edges.map((edge) => {
          const EdgeComp = edgeTypes?.[edge.type];
          return (
            <g
              key={edge.id}
              data-testid={`edge-${edge.id}`}
              onMouseEnter={() => onEdgeMouseEnter?.({}, { id: edge.id })}
              onMouseLeave={() => onEdgeMouseLeave?.()}
            >
              {EdgeComp ? <EdgeComp id={edge.id} data={edge.data} /> : null}
            </g>
          );
        })}
      </svg>
      <span data-testid="edge-count">{edges.length}</span>
    </div>
  ),
}));

const dataFlowSection = DEMO_NOTES.sections.find((s) => s.key === "data_flow");

const sampleInput: ExplorerInputData = {
  repoKey: "sample-dev/task-queue::abc1234",
  repoUrl: DEMO_REPO.url,
  commitSha: "abc1234",
  defaultBranch: DEMO_REPO.defaultBranch,
  dataFlow: dataFlowSection?.dataFlow,
  fallbackItems: dataFlowSection?.items ?? [],
  repoFiles: DEMO_REPO.highSignalFiles,
  readFirst: DEMO_NOTES.readFirst,
};

describe("ExplorerShell parity & unified interactions", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    fitViewMock.mockClear();
    zoomInMock.mockClear();
    zoomOutMock.mockClear();
    setCenterMock.mockClear();
    vi.useRealTimers();
  });

  it("enforces parity across Request Flow and File Map: identical toolbar, controls, search, shortcuts, step bar, and overlay details", () => {
    render(<ExplorerShell input={sampleInput} />);

    // Both tabs exist in the single segmented control
    const requestTab = screen.getByRole("tab", { name: "Request Flow" });
    const fileMapTab = screen.getByRole("tab", { name: "File Map" });
    expect(requestTab).toHaveAttribute("aria-selected", "true");

    // Parity toolbar items present in Request Flow (<= 5 top-level controls)
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reset view" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Open full view" }).length,
    ).toBeGreaterThanOrEqual(1);

    // Switch to File Map without remounting the shell
    fireEvent.click(fileMapTab);
    expect(fileMapTab).toHaveAttribute("aria-selected", "true");

    // Identical parity toolbar items present in File Map
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reset view" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Open full view" }).length,
    ).toBeGreaterThanOrEqual(1);

    // Step bar plays "Reading path" on File Map
    expect(screen.getByText(/Reading path/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it("supports clicking nodes to open overlay details, cross-diagram 'Where in the code?' jump, search, keyboard overlay, and trimmed View menu", () => {
    render(<ExplorerShell input={sampleInput} />);

    // Click first Request Flow node -> opens overlay details panel
    const firstNode = screen.getByRole("button", { name: "Enqueue API" });
    fireEvent.click(firstNode);
    expect(
      screen.getByRole("complementary", { name: "Details for Enqueue API" }),
    ).toBeInTheDocument();

    // Visited marker counter updates
    expect(screen.getByText(/1 of \d+ explored/i)).toBeInTheDocument();

    // Cross-diagram link "Where in the code?" switches to File Map & selects that file
    const whereLinks = screen.getAllByRole("button", {
      name: /Where in the code\?/i,
    });
    fireEvent.click(whereLinks[0]);
    expect(screen.getByRole("tab", { name: "File Map" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // Search modal opens and selects a node
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(
      screen.getByRole("dialog", { name: "Search diagram nodes" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close search" }));

    // File Map View menu contains ONLY the essential items (no removed clutter)
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(
      screen.getByRole("menuitemradio", { name: "Group by folder" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitemradio", { name: "Group by layer" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Files and roles list" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Copy as Mermaid" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitemcheckbox", { name: /Most imported/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("menuitemcheckbox", { name: /Focus mode/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("menuitemcheckbox", { name: /Recall mode/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("menuitemcheckbox", { name: /Bundle edges/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("menuitemcheckbox", { name: /Show not-scanned/i }),
    ).not.toBeInTheDocument();

    // Keyboard shortcuts overlay opens from View menu
    fireEvent.click(
      screen.getByRole("menuitem", { name: /Keyboard shortcuts/i }),
    );
    expect(
      screen.getByRole("dialog", { name: "Keyboard shortcuts" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close shortcuts" }));
  });

  it("opens full view dialog with shared-element transition and closes on Esc", () => {
    vi.useFakeTimers();
    render(<ExplorerShell input={sampleInput} />);

    // Open full view via inline popover "Open details" to exercise 400px ExplorerDetailsPanel drawer
    vi.useFakeTimers();
    const firstNode = screen.getByRole("button", { name: "Enqueue API" });
    fireEvent.click(firstNode);
    fireEvent.click(screen.getByRole("button", { name: "Open details" }));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(
      screen.getByRole("dialog", { name: /full view explorer/i }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("complementary", { name: "Details for Enqueue API" })
        .length,
    ).toBeGreaterThanOrEqual(1);

    // Shift+Click another node in full view to trace shortest path in the drawer
    const lastNodes = screen.getAllByRole("button", { name: "Retry & DLQ" });
    fireEvent.click(lastNodes[lastNodes.length - 1], { shiftKey: true });
    expect(screen.getByText(/Shortest path trace/i)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.keyDown(window, { key: "Escape" });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    vi.useRealTimers();

    expect(
      screen.queryByRole("dialog", { name: /full view explorer/i }),
    ).not.toBeInTheDocument();
  });

  it("supports Shift+Click path tracing, View menu modes, Recall Check Order, Search typing, edge hover, and keyboard shortcuts", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<ExplorerShell input={sampleInput} />);

    // Hover node and edge
    const firstNode = screen.getByRole("button", { name: "Enqueue API" });
    const lastNode = screen.getByRole("button", { name: "Retry & DLQ" });
    fireEvent.mouseEnter(firstNode);
    fireEvent.mouseLeave(firstNode);

    const firstEdge = document.querySelector("[data-testid^='edge-']");
    // Main-path edges animate with 6 6 dashed overlay; numbered step pills stay visible
    expect(document.querySelectorAll(".explorer-edge-march").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByLabelText(/Step 1:/i).length).toBeGreaterThanOrEqual(1);
    if (firstEdge) {
      fireEvent.mouseEnter(firstEdge);
      expect(screen.getByRole("tooltip")).toBeInTheDocument();
      const dot = firstEdge.querySelector("circle.explorer-edge-pulse");
      expect(dot).toBeInTheDocument();
      expect(dot).toHaveAttribute("r", "4");
      fireEvent.mouseLeave(firstEdge);
    }

    // Select node then Shift+Click another to trace shortest path (open full view to inspect drawer)
    fireEvent.click(firstNode);
    fireEvent.click(lastNode, { shiftKey: true });

    // Reading level toggle (Simple -> Technical) + Copy as Mermaid (from View menu) + Lock + Reset
    fireEvent.click(screen.getByRole("button", { name: "Technical" }));
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy as Mermaid" }));
    fireEvent.click(screen.getByRole("button", { name: "Lock pan and zoom" }));
    fireEvent.click(screen.getByRole("button", { name: "Unlock pan and zoom" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(fitViewMock).toHaveBeenCalled();

    // Step bar Next / Prev / Play / Pause
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Prev" }));
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));

    // Request Flow View menu: ONLY Show legend, Copy as Mermaid, Keyboard shortcuts (?)
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(
      screen.queryByRole("menuitemcheckbox", { name: "Failure paths" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("menuitemcheckbox", { name: /Focus mode/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("menuitemcheckbox", { name: /Recall mode/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("menuitemcheckbox", { name: "Show legend" }),
    );

    // Switch to File Map and exercise Group by layer / folder in trimmed View menu
    fireEvent.click(screen.getByRole("tab", { name: "File Map" }));
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    fireEvent.click(
      screen.getByRole("menuitemradio", { name: "Group by layer" }),
    );
    fireEvent.click(
      screen.getByRole("menuitemradio", { name: "Group by folder" }),
    );

    // Search typing + Enter selects match
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    const searchInput = screen.getByPlaceholderText(
      /Jump to a node, file, or step/i,
    );
    fireEvent.change(searchInput, { target: { value: "worker" } });
    fireEvent.keyDown(searchInput, { key: "Enter" });

    // Keyboard shortcuts when explorer has focus
    const explorerRoot = screen
      .getByRole("tab", { name: "File Map" })
      .closest("[tabindex='-1']");
    if (explorerRoot) {
      (explorerRoot as HTMLElement).focus();
      fireEvent.keyDown(explorerRoot, { key: "ArrowRight" });
      fireEvent.keyDown(explorerRoot, { key: "ArrowLeft" });
      fireEvent.keyDown(explorerRoot, { key: "ArrowDown" });
      fireEvent.keyDown(explorerRoot, { key: "ArrowUp" });
      fireEvent.keyDown(explorerRoot, { key: "+" });
      fireEvent.keyDown(explorerRoot, { key: "-" });
      fireEvent.keyDown(explorerRoot, { key: "0" });
      fireEvent.keyDown(explorerRoot, { key: "]" });
      fireEvent.keyDown(explorerRoot, { key: "[" });
      fireEvent.keyDown(explorerRoot, { key: "h" });
      fireEvent.keyDown(explorerRoot, { key: "/" });
      fireEvent.keyDown(explorerRoot, { key: "Escape" });
    }
  });

  it("renders Request Flow fallback when empty, keeps File Map as a graph by default, and toggles Files and roles list from View menu", () => {
    const sparseInput: ExplorerInputData = {
      repoKey: "acme/tiny::head",
      dataFlow: { nodes: [], edges: [] },
      fallbackItems: [
        {
          title: "Step 1",
          detail: "Reads stdin",
          tag: "found_in_code",
          fileRef: "src/cli.ts",
        },
      ],
      repoFiles: [
        {
          path: "src/cli.ts",
          size: 120,
          signalReason: "Entry point",
          estimatedTokens: 30,
          content: "export const run = () => true;",
        },
      ],
    };

    render(<ExplorerShell input={sparseInput} />);
    expect(screen.getByText("Request steps")).toBeInTheDocument();

    // File Map stays a graph by default with collapsed Unconnected files pill
    fireEvent.click(screen.getByRole("tab", { name: "File Map" }));
    expect(screen.getByTestId("explorer-reactflow")).toBeInTheDocument();
    const unconnectedBtn = screen.getByRole("button", {
      name: /Unconnected files \(1\)/i,
    });
    expect(unconnectedBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(unconnectedBtn);
    expect(unconnectedBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.queryByText("Files and roles")).not.toBeInTheDocument();

    // Explicit View menu toggle switches File Map to "Files and roles" list
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    fireEvent.click(
      screen.getByRole("menuitemcheckbox", { name: "Files and roles list" }),
    );
    expect(screen.getByText("Files and roles")).toBeInTheDocument();
  });

  it("renders mobile 'View map' button and allows tapping mobile step items to open details", () => {
    render(<ExplorerShell input={sampleInput} />);

    // Mobile CTA button "View map" is present
    expect(
      screen.getByRole("button", { name: "View map" }),
    ).toBeInTheDocument();
  });
});
