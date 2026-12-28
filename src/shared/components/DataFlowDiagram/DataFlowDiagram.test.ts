import { createElement } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import type { NoteItem } from "@/lib/types/notes.types";
import { DataFlowDiagram } from "./DataFlowDiagram";
import {
  buildFlowEdges,
  buildFlowNodes,
  getConnectedEdgeIds,
  stripLeadingStepPrefix,
} from "./dataFlowDiagram.utils";

const demoDataFlowSection = DEMO_NOTES.sections.find(
  (section) => section.key === "data_flow",
);
const demoNodes = demoDataFlowSection?.dataFlow?.nodes ?? [];
const demoEdges = demoDataFlowSection?.dataFlow?.edges ?? [];

describe("dataFlowDiagram.utils", () => {
  it("finds connected edge IDs for an active node", () => {
    const connected = getConnectedEdgeIds(demoEdges, "jobs-table");
    expect(connected.has("edge-enqueue-jobs")).toBe(true);
    expect(connected.has("edge-jobs-worker")).toBe(true);
    expect(connected.has("edge-worker-retry")).toBe(false);
    expect(getConnectedEdgeIds(demoEdges, null).size).toBe(0);
  });

  it("auto-positions nodes when explicit coordinates are omitted", () => {
    const unpositioned = demoNodes.map((node) => ({
      ...node,
      position: undefined,
    }));
    const built = buildFlowNodes(
      unpositioned,
      "enqueue-api",
      "jobs-table",
      () => {},
      () => {},
    );

    expect(built[0].position).toEqual({ x: 0, y: 48 });
    expect(built[1].position).toEqual({ x: 270, y: 48 });
    expect(built[0].data.isSelected).toBe(true);
    expect(built[1].data.isHovered).toBe(true);
  });

  it("highlights connected edges with animated style", () => {
    const highlighted = buildFlowEdges(
      demoEdges,
      new Set(["edge-enqueue-jobs"]),
    );

    expect(highlighted[0].animated).toBe(true);
    expect(highlighted[0].zIndex).toBe(20);
    expect(highlighted[1].animated).toBe(false);
    expect(highlighted[1].zIndex).toBe(10);
  });

  it("strips leading numeric step prefixes for fallback titles", () => {
    expect(stripLeadingStepPrefix("1. Enqueue with conflict handling")).toBe(
      "Enqueue with conflict handling",
    );
  });
});

describe("DataFlowDiagram", () => {
  it("renders interactive nodes, hover tooltip, click detail panel, and reset button", () => {
    render(
      createElement(DataFlowDiagram, {
        nodes: demoNodes,
        edges: demoEdges,
      }),
    );

    expect(
      screen.getByLabelText("Interactive data flow diagram"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reset view" }),
    ).toBeInTheDocument();

    const workerButton = screen.getByLabelText(/Worker Claim/i);
    expect(workerButton).toBeInTheDocument();

    fireEvent.mouseEnter(workerButton);
    const tooltip = screen.getByRole("tooltip");
    expect(tooltip).toHaveTextContent(
      "Claims one due job per transaction without blocking concurrent worker replicas.",
    );
    expect(tooltip).toHaveTextContent("src/queue/worker.ts");

    fireEvent.mouseLeave(workerButton);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    fireEvent.click(workerButton);
    const detailPanel = screen.getByRole("region", {
      name: "Worker Claim details",
    });
    expect(detailPanel).toBeInTheDocument();
    expect(detailPanel).toHaveTextContent("FOR UPDATE SKIP LOCKED");
    expect(detailPanel).toHaveTextContent("Why this matters");
    expect(detailPanel).toHaveTextContent("src/queue/worker.ts");

    fireEvent.click(screen.getByRole("button", { name: "Close node details" }));
    expect(
      screen.queryByRole("region", { name: "Worker Claim details" }),
    ).not.toBeInTheDocument();

    fireEvent.keyDown(workerButton, { key: "Enter" });
    expect(
      screen.getByRole("region", { name: "Worker Claim details" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
  });

  it("renders a simplified connected vertical flow fallback when no structured nodes exist", () => {
    const fallbackItems: readonly NoteItem[] = [
      {
        title: "1. Receive webhook",
        detail: "Verifies HMAC signature before parsing JSON.",
        fileRef: "src/api/webhook.ts",
        tag: "found_in_code",
      },
      {
        title: "2. Persist event",
        detail: "Inserts event row inside an idempotent transaction.",
        fileRef: "src/db/events.ts",
        tag: "found_in_code",
      },
    ];

    render(
      createElement(DataFlowDiagram, {
        fallbackItems,
      }),
    );

    expect(
      screen.getByRole("list", { name: "Data flow steps" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Receive webhook")).toBeInTheDocument();
    expect(screen.getByText("Persist event")).toBeInTheDocument();
    expect(screen.getByText("src/api/webhook.ts")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Interactive data flow diagram"),
    ).not.toBeInTheDocument();
  });
});
