import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_CONSTANTS } from "@/shared/constants/theme.constants";
import { useTheme } from "./useTheme";

type SystemScheme = "dark" | "light" | "none";

const mockMatchMedia = (scheme: SystemScheme) => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches:
        (scheme === "dark" && query === THEME_CONSTANTS.MEDIA_QUERY_DARK) ||
        (scheme === "light" && query === THEME_CONSTANTS.MEDIA_QUERY_LIGHT),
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
    mockMatchMedia("none");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults to light mode when no storage or system preference is set without writing to storage", () => {
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("light");
    expect(result.current.isDark).toBe(false);
    expect(
      document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME),
    ).toBe(false);
    expect(window.localStorage.getItem(THEME_CONSTANTS.STORAGE_KEY)).toBeNull();
  });

  it("follows system light preference when no manual override is stored", () => {
    mockMatchMedia("light");

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("light");
    expect(result.current.isDark).toBe(false);
    expect(
      document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME),
    ).toBe(false);
  });

  it("follows system dark preference when no manual override is stored", () => {
    mockMatchMedia("dark");

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("dark");
    expect(result.current.isDark).toBe(true);
    expect(
      document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME),
    ).toBe(true);
  });

  it("prefers saved localStorage theme over system preference", () => {
    mockMatchMedia("dark");
    window.localStorage.setItem(THEME_CONSTANTS.STORAGE_KEY, "light");

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("light");
    expect(result.current.isDark).toBe(false);
  });

  it("persists manual toggles to localStorage under the theme key", () => {
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_CONSTANTS.STORAGE_KEY)).toBe("dark");
    expect(
      document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME),
    ).toBe(true);

    act(() => {
      result.current.setTheme("light");
    });
    expect(result.current.theme).toBe("light");
    expect(window.localStorage.getItem(THEME_CONSTANTS.STORAGE_KEY)).toBe("light");
    expect(
      document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME),
    ).toBe(false);
  });

  it("handles restricted localStorage gracefully while still allowing toggles", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");

    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe("dark");
    expect(
      document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME),
    ).toBe(true);
  });

  it("reacts to cross-tab storage events and system color-scheme media changes", () => {
    let mediaChangeListener: (() => void) | null = null;
    let isSystemDark = false;

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: isSystemDark && query === THEME_CONSTANTS.MEDIA_QUERY_DARK,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn((_ev: string, cb: () => void) => {
          if (query === THEME_CONSTANTS.MEDIA_QUERY_DARK) {
            mediaChangeListener = cb;
          }
        }),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");

    act(() => {
      isSystemDark = true;
      mediaChangeListener?.();
    });
    expect(result.current.theme).toBe("dark");

    act(() => {
      window.localStorage.setItem(THEME_CONSTANTS.STORAGE_KEY, "light");
      window.dispatchEvent(
        new StorageEvent("storage", { key: THEME_CONSTANTS.STORAGE_KEY }),
      );
    });
    expect(result.current.theme).toBe("light");
  });
});
