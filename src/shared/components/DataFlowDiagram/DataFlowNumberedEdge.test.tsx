import { cleanup, render, screen } from "@testing-library/react";
import { Position } from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataFlowNumberedEdge } from "./DataFlowNumberedEdge";

vi.mock("@xyflow/react", async () => {
  const actual = await vi.importActual<typeof import("@xyflow/react")>(
    "@xyflow/react",
  );
  return {
    ...actual,
    BaseEdge: ({ id }: { id: string }) => <path data-testid={`edge-${id}`} />,
    EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="edge-label-renderer">{children}</div>
    ),
    getSmoothStepPath: () => ["M0,0 L100,0", 50, 0] as const,
  };
});

const baseEdgeProps = (data: Record<string, unknown>): EdgeProps =>
  ({
    id: "e1",
    source: "n1",
    target: "n2",
    sourceX: 0,
    sourceY: 0,
    targetX: 100,
    targetY: 0,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    data,
  }) as unknown as EdgeProps;

describe("DataFlowNumberedEdge", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders a compact numbered pill for normal and active edges", () => {
    const { rerender } = render(
      <svg>
        <DataFlowNumberedEdge
          {...baseEdgeProps({
            stepNumber: 2,
            fullLabel: "POST /jobs",
            isActive: false,
          })}
        />
      </svg>,
    );

    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByLabelText("Step 2: POST /jobs")).toBeInTheDocument();

    rerender(
      <svg>
        <DataFlowNumberedEdge
          {...baseEdgeProps({
            stepNumber: 2,
            isActive: true,
            pillOffsetX: 10,
            pillOffsetY: -28,
          })}
        />
      </svg>,
    );
    expect(screen.getByLabelText("Step 2")).toBeInTheDocument();
  });

  it("renders amber retry and red 429/Blocked error pills", () => {
    const { rerender } = render(
      <svg>
        <DataFlowNumberedEdge
          {...baseEdgeProps({
            stepNumber: 4,
            fullLabel: "Retry / DLQ",
            failureKind: "retry",
          })}
        />
      </svg>,
    );

    expect(
      screen.getByLabelText("Step 4: Retry / DLQ").getAttribute("class"),
    ).toContain("text-sem-amber-text");

    rerender(
      <svg>
        <DataFlowNumberedEdge
          {...baseEdgeProps({
            stepNumber: 5,
            fullLabel: "429 Rate Limited",
            failureKind: "error",
            errorTag: "429",
          })}
        />
      </svg>,
    );

    expect(screen.getByText("429")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Step 5: 429 Rate Limited").getAttribute("class"),
    ).toContain("text-sem-red-text");
  });
});
