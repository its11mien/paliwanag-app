import { createElement } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BrandWordmark } from "./BrandWordmark";

let mockPathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

describe("BrandWordmark", () => {
  beforeEach(() => {
    mockPathname = "/";
  });

  it("renders accessible Paliwanag link with aria-hidden SVG mark and aliwanag text", () => {
    render(createElement(BrandWordmark, { size: "header" }));

    const link = screen.getByRole("link", { name: "Paliwanag" });
    expect(link).toHaveAttribute("href", "/");
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(link.textContent).toBe("aliwanag");
  });

  it("scrolls to top and clears hash when clicked on /", () => {
    const scrollToSpy = vi
      .spyOn(window, "scrollTo")
      .mockImplementation(() => {});
    const replaceStateSpy = vi.spyOn(window.history, "replaceState");
    window.history.pushState(null, "", "/#privacy");

    render(createElement(BrandWordmark));
    fireEvent.click(screen.getByRole("link", { name: "Paliwanag" }));

    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(replaceStateSpy).toHaveBeenCalledWith(null, "", "/");

    scrollToSpy.mockRestore();
    replaceStateSpy.mockRestore();
  });
});
