import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HERO_CONSTANTS } from "@/features/LandingPage/Hero/model/constants/heroView.constants";
import { useHeroRepoForm } from "./useHeroRepoForm";

describe("useHeroRepoForm", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads an existing GitHub PAT from localStorage on mount", () => {
    window.localStorage.setItem(
      HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT,
      "test-saved-token",
    );

    const { result } = renderHook(() => useHeroRepoForm());

    expect(result.current.token).toBe("test-saved-token");
  });

  it("validates the URL on submit and calls onScan with normalized repo and token", () => {
    const onScan = vi.fn();
    const { result } = renderHook(() => useHeroRepoForm({ onScan }));

    const preventDefault = vi.fn();
    act(() => {
      result.current.handleSubmit({ preventDefault });
    });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(result.current.urlError).toBe(
      HERO_CONSTANTS.VALIDATION.EMPTY_URL_ERROR,
    );
    expect(onScan).not.toHaveBeenCalled();

    act(() => {
      result.current.handleUrlChange("https://github.com/sample-dev/task-queue/");
      result.current.handleTokenChange("test-token-placeholder");
    });

    expect(result.current.urlError).toBeNull();
    expect(
      window.localStorage.getItem(HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT),
    ).toBe("test-token-placeholder");

    act(() => {
      result.current.handleSubmit({ preventDefault });
    });

    expect(result.current.urlError).toBeNull();
    expect(onScan).toHaveBeenCalledWith({
      repo: {
        owner: "sample-dev",
        repo: "task-queue",
        normalizedUrl: "https://github.com/sample-dev/task-queue",
      },
      token: "test-token-placeholder",
    });
  });

  it("clears the stored token, hides visibility, and toggles accordion state", () => {
    const { result } = renderHook(() => useHeroRepoForm());

    act(() => {
      result.current.toggleTokenAccordion();
      result.current.handleTokenChange("test-clear-token");
      result.current.toggleTokenVisibility();
    });

    expect(result.current.isTokenAccordionOpen).toBe(true);
    expect(result.current.isTokenVisible).toBe(true);
    expect(result.current.token).toBe("test-clear-token");

    act(() => {
      result.current.handleClearToken();
    });

    expect(result.current.token).toBe("");
    expect(result.current.isTokenVisible).toBe(false);
    expect(
      window.localStorage.getItem(HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT),
    ).toBeNull();
  });

  it("populates the demo URL and calls onTryDemo", () => {
    const onTryDemo = vi.fn();
    const { result } = renderHook(() => useHeroRepoForm({ onTryDemo }));

    act(() => {
      result.current.handleSubmit({ preventDefault: vi.fn() });
    });
    expect(result.current.urlError).not.toBeNull();

    act(() => {
      result.current.handleTryDemo();
    });

    expect(result.current.repoUrl).toBe(HERO_CONSTANTS.TOP_ROW.DEMO_REPO_URL);
    expect(result.current.urlError).toBeNull();
    expect(onTryDemo).toHaveBeenCalledTimes(1);
  });

  it("handles restricted localStorage safely without throwing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    const { result } = renderHook(() => useHeroRepoForm());

    act(() => {
      result.current.handleTokenChange("test-fallback-token");
    });
    expect(result.current.token).toBe("test-fallback-token");

    act(() => {
      result.current.handleClearToken();
    });
    expect(result.current.token).toBe("");
  });
});
