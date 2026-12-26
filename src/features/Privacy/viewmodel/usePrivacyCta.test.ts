import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePrivacyCta } from "./usePrivacyCta";

describe("usePrivacyCta", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("smooth-scrolls to and focuses the hero URL input when present", () => {
    const input = document.createElement("input");
    input.type = "url";
    input.scrollIntoView = vi.fn();
    const focusSpy = vi.spyOn(input, "focus");
    document.body.appendChild(input);

    const { result } = renderHook(() => usePrivacyCta());

    act(() => {
      result.current.handleScanRepoClick();
    });

    expect(input.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "center",
    });
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("falls back to smooth-scrolling to top when no URL input is mounted", () => {
    const scrollToSpy = vi
      .spyOn(window, "scrollTo")
      .mockImplementation(() => {});

    const { result } = renderHook(() => usePrivacyCta());

    act(() => {
      result.current.handleScanRepoClick();
    });

    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });
});
