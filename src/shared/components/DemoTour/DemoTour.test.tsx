import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeViewportSafeTooltipPosition,
  DemoTour,
} from "./DemoTour";
import { getTourStepsForRoute } from "./tourSteps";
import {
  clearDemoTourSession,
  readDemoTourSession,
  startDemoTourSession,
} from "./tourSession.utils";
import type { DemoTourRoute } from "./tourSteps";

interface TestHarnessProps {
  route: DemoTourRoute;
  initialOpen?: boolean;
  autoStart?: boolean;
  targets?: readonly string[];
}

function DemoTourHarness({
  route,
  initialOpen = false,
  autoStart = false,
  targets = [],
}: TestHarnessProps) {
  const [isOpen, setIsOpen] = useState(initialOpen);

  return (
    <div>
      {targets.map((targetId) => (
        <div key={targetId} data-tour={targetId}>
          Target {targetId}
        </div>
      ))}
      <button type="button" onClick={() => setIsOpen(true)}>
        Start Tour
      </button>
      <DemoTour
        route={route}
        isOpen={isOpen}
        autoStart={autoStart}
        onOpenChange={setIsOpen}
      />
    </div>
  );
}

describe("tourSteps", () => {
  it("groups steps strictly by route (/files, /key, /notes)", () => {
    expect(getTourStepsForRoute("/files").map((s) => s.id)).toEqual([
      "file-filtering",
    ]);
    expect(getTourStepsForRoute("/key").map((s) => s.id)).toEqual([
      "key-setup",
    ]);
    expect(getTourStepsForRoute("/notes").map((s) => s.id)).toEqual([
      "breakdown-sections",
      "data-flow",
      "interview-qas",
      "export-options",
    ]);
  });
});

describe("computeViewportSafeTooltipPosition", () => {
  it("places tooltip below the target when there is enough space", () => {
    const pos = computeViewportSafeTooltipPosition(
      { top: 100, left: 60, width: 300, height: 80 },
      1200,
      900,
      200,
    );
    expect(pos).toEqual({ top: 194, left: 60 });
  });

  it("flips tooltip above the target when space below is insufficient", () => {
    const pos = computeViewportSafeTooltipPosition(
      { top: 650, left: 60, width: 300, height: 100 },
      1200,
      800,
      200,
    );
    expect(pos).toEqual({ top: 436, left: 60 });
  });

  it("clamps tooltip strictly inside the viewport for very tall targets", () => {
    const pos = computeViewportSafeTooltipPosition(
      { top: 20, left: 1000, width: 300, height: 760 },
      1200,
      800,
      220,
    );
    expect(pos.top).toBe(800 - 220 - 16);
    expect(pos.left).toBe(1200 - 380 - 16);
  });
});

describe("DemoTour", () => {
  afterEach(() => {
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    vi.restoreAllMocks();
  });

  it("shows only /files steps on /files (Step 1 of 1) and locks/unlocks scrolling", () => {
    render(
      <DemoTourHarness
        route="/files"
        autoStart={true}
        targets={["file-filtering"]}
      />,
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 1")).toBeInTheDocument();
    expect(
      screen.getByText("Static-First File Filtering & Token Budget"),
    ).toBeInTheDocument();

    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.body.style.overflow).toBe("");
  });

  it("shows only existing /notes targets in order and unlocks scroll on Skip or Escape", () => {
    render(
      <DemoTourHarness
        route="/notes"
        autoStart={true}
        targets={[
          "breakdown-sections",
          "data-flow",
          "interview-qas",
          "export-options",
        ]}
      />,
    );

    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(screen.getByText("What / How / Why Breakdown")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    expect(
      screen.getByText("Interactive Data Flow Diagram"),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Start Tour" }));
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("programmatically centers the target and positions the spotlight and tooltip card", async () => {
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 40,
      y: 120,
      width: 320,
      height: 80,
      top: 120,
      left: 40,
      right: 360,
      bottom: 200,
      toJSON: () => ({}),
    });

    render(
      <DemoTourHarness
        route="/files"
        initialOpen={true}
        targets={["file-filtering"]}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("demo-tour-spotlight")).toBeInTheDocument();
    });

    expect(scrollIntoViewMock).toHaveBeenCalledWith({
      behavior: "instant",
      block: "center",
    });

    const card = screen.getByTestId("demo-tour-card");
    expect(card.style.top).toBeTruthy();
    expect(card.style.left).toBeTruthy();
  });

  it("resumes automatically across routes via sessionStorage and clears session on Skip", async () => {
    clearDemoTourSession();
    startDemoTourSession(0);

    render(
      <DemoTourHarness
        route="/files"
        initialOpen={false}
        autoStart={false}
        targets={["file-filtering"]}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Skip" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(readDemoTourSession()).toBeNull();
  });
});
