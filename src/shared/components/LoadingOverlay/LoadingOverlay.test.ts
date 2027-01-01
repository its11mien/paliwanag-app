import { createElement } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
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
    vi.useRealTimers();
  });

  it("renders nothing and does not lock scroll when closed", () => {
    render(
      createElement(LoadingOverlay, {
        isOpen: false,
        title: "Generating interview notes...",
      }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("renders accessible dialog with stepped progress, elapsed timer, and locks/restores body scroll", () => {
    const { rerender, unmount } = render(
      createElement(LoadingOverlay, {
        isOpen: true,
        title: "Generating interview notes...",
        subtitle: "its11mien/paliwanag-app · Gemini · 23 files",
        steps: SAMPLE_STEPS,
        currentStepIndex: 1,
      }),
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-busy", "true");

    const statusNodes = screen.getAllByRole("status");
    const politeRegion = statusNodes.find(
      (node) => node.getAttribute("aria-live") === "polite",
    );
    expect(politeRegion).toBeDefined();

    expect(
      screen.getByText("Generating interview notes..."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("its11mien/paliwanag-app · Gemini · 23 files"),
    ).toBeInTheDocument();

    SAMPLE_STEPS.forEach((step) => {
      expect(screen.getAllByText(step).length).toBeGreaterThanOrEqual(1);
    });

    const activeItem = screen
      .getAllByText("Sending context to AI provider...")
      .map((el) => el.closest("li"))
      .find(Boolean);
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

  it("shows 20s nudge (dismissible via Keep waiting), 45s fallback (Copy prompt pack without cancelling), retry message, and Esc = Cancel", async () => {
    vi.useFakeTimers();
    const onCancel = vi.fn();
    const onRetry = vi.fn();
    const onCopyPromptPack = vi.fn().mockResolvedValue(14_200);

    const { rerender } = render(
      createElement(LoadingOverlay, {
        isOpen: true,
        title: "Generating interview notes",
        providerLabel: "Gemini",
        steps: SAMPLE_STEPS,
        currentStepIndex: 0,
        retryMessage: "Retrying (attempt 2 of 3) after a provider error (503)",
        onCancel,
        onRetry,
        onCopyPromptPack,
      }),
    );

    expect(
      screen.getAllByText(/Retrying \(attempt 2 of 3\)/i).length,
    ).toBeGreaterThanOrEqual(1);

    // Advance stage to record stage duration
    rerender(
      createElement(LoadingOverlay, {
        isOpen: true,
        title: "Generating interview notes",
        providerLabel: "Gemini",
        steps: SAMPLE_STEPS,
        currentStepIndex: 1,
        onCancel,
        onRetry,
        onCopyPromptPack,
      }),
    );

    // At 20s -> nudge appears
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(screen.getByText("TAKING LONGER THAN USUAL")).toBeInTheDocument();
    expect(screen.getByLabelText("Elapsed time 0:20")).toBeInTheDocument();

    // Keep waiting dismisses the 20s nudge
    fireEvent.click(screen.getByRole("button", { name: "Keep waiting" }));
    expect(
      screen.queryByText("TAKING LONGER THAN USUAL"),
    ).not.toBeInTheDocument();

    // At 45s -> fallback appears with Copy prompt pack + Try again
    act(() => {
      vi.advanceTimersByTime(25_000);
    });
    expect(screen.getByLabelText("Elapsed time 0:45")).toBeInTheDocument();
    expect(
      screen.getAllByText(/Still waiting on Gemini/i).length,
    ).toBeGreaterThanOrEqual(1);

    // Clicking Copy prompt pack copies without calling onCancel
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Copy prompt pack" }),
      );
    });
    expect(onCopyPromptPack).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByText("Copied · about 14k tokens")).toBeInTheDocument();

    // Try again button calls onRetry
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    // Pressing Esc triggers onCancel immediately
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
