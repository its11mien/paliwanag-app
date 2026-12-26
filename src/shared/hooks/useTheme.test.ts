import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_CONSTANTS } from "@/shared/constants/theme.constants";
import { useTheme } from "./useTheme";

const mockMatchMedia = (matches: boolean) => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

describe("useTheme", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove(THEME_CONSTANTS.DARK_CLASS_NAME);
    mockMatchMedia(false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults to light theme and syncs storage and document class", () => {
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("light");
    expect(result.current.isDark).toBe(false);
    expect(document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME)).toBe(false);
    expect(window.localStorage.getItem(THEME_CONSTANTS.STORAGE_KEY)).toBe("light");
  });

  it("reads an existing stored dark theme preference", () => {
    window.localStorage.setItem(THEME_CONSTANTS.STORAGE_KEY, "dark");

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("dark");
    expect(result.current.isDark).toBe(true);
    expect(document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME)).toBe(true);
  });

  it("falls back to prefers-color-scheme when storage is empty", () => {
    mockMatchMedia(true);

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("dark");
    expect(result.current.isDark).toBe(true);
  });

  it("toggles and explicitly sets the theme", () => {
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME)).toBe(true);

    act(() => {
      result.current.setTheme("light");
    });
    expect(result.current.theme).toBe("light");
    expect(document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME)).toBe(false);
  });

  it("handles restricted localStorage gracefully without throwing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    const { result } = renderHook(() => useTheme("dark"));

    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME)).toBe(true);
  });
});
