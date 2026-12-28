import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LoadingOverlay } from "./LoadingOverlay";

const SAMPLE_STEPS = [
  "Filtering high-signal files...",
  "Sending context to AI provider...",
  "Building Data Flow diagram...",
] as const;

describe("LoadingOverlay", () => {
  afterEach(() => {
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  });

  it("renders nothing and does not lock scroll when closed", () => {
    render(
      createElement(LoadingOverlay, {
        isOpen: false,
        title: "Generating interview notes...",
      }),
    );

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("renders accessible status overlay with stepped progress and locks/restores body scroll", () => {
    const { rerender, unmount } = render(
      createElement(LoadingOverlay, {
        isOpen: true,
        title: "Generating interview notes...",
        subtitle: "Usually takes a few seconds",
        steps: SAMPLE_STEPS,
        currentStepIndex: 1,
      }),
    );

    const statusNodes = screen.getAllByRole("status");
    const overlay = statusNodes.find(
      (node) => node.getAttribute("aria-live") === "polite",
    );
    expect(overlay).toBeDefined();
    expect(overlay).toHaveAttribute("aria-busy", "true");

    expect(
      screen.getByText("Generating interview notes..."),
    ).toBeInTheDocument();
    expect(screen.getByText("Usually takes a few seconds")).toBeInTheDocument();

    SAMPLE_STEPS.forEach((step) => {
      expect(screen.getByText(step)).toBeInTheDocument();
    });

    const activeItem = screen
      .getByText("Sending context to AI provider...")
      .closest("li");
    expect(activeItem).toHaveAttribute("aria-current", "step");

    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("hidden");

    // Closing restores scroll
    rerender(
      createElement(LoadingOverlay, {
        isOpen: false,
        title: "Generating interview notes...",
        steps: SAMPLE_STEPS,
        currentStepIndex: 1,
      }),
    );

    expect(
      screen.queryByText("Generating interview notes..."),
    ).not.toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.body.style.overflow).toBe("");

    // Re-opening and unmounting restores scroll cleanly
    rerender(
      createElement(LoadingOverlay, {
        isOpen: true,
        title: "Generating interview notes...",
      }),
    );
    expect(document.body.style.overflow).toBe("hidden");

    unmount();
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.body.style.overflow).toBe("");
  });
});
