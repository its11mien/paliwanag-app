import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SmoothScrollProvider } from "./SmoothScrollProvider";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("SmoothScrollProvider", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("skips Lenis and calls window.scrollTo(0, 0) when prefers-reduced-motion is active", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: query.includes("prefers-reduced-motion"),
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        }) as MediaQueryList,
    );
    const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});

    render(
      createElement(
        SmoothScrollProvider,
        null,
        createElement("div", null, "Page body"),
      ),
    );

    expect(screen.getByText("Page body")).toBeInTheDocument();
    expect(scrollToSpy).toHaveBeenCalledWith(0, 0);
  });

  it("skips Lenis on touch devices (pointer: coarse)", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: query.includes("pointer: coarse"),
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        }) as MediaQueryList,
    );
    const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});

    render(
      createElement(
        SmoothScrollProvider,
        null,
        createElement("div", null, "Mobile body"),
      ),
    );

    expect(screen.getByText("Mobile body")).toBeInTheDocument();
    expect(scrollToSpy).toHaveBeenCalledWith(0, 0);
  });
});
