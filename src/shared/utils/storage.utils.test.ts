import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearAllPaliwanagStorage,
  getSessionItem,
  getStorageItem,
  isGitHubTokenSessionOnly,
  readGitHubToken,
  removeSessionItem,
  removeStorageItem,
  setSessionItem,
  setStorageItem,
  writeGitHubToken,
} from "./storage.utils";

describe("storage.utils", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("writes, reads, and removes values in localStorage and sessionStorage", () => {
    expect(getStorageItem("theme")).toBeNull();
    expect(getSessionItem("temp")).toBeNull();

    expect(setStorageItem("theme", "dark")).toBe(true);
    expect(getStorageItem("theme")).toBe("dark");
    expect(setSessionItem("temp", "abc")).toBe(true);
    expect(getSessionItem("temp")).toBe("abc");

    expect(removeStorageItem("theme")).toBe(true);
    expect(removeSessionItem("temp")).toBe(true);
    expect(getStorageItem("theme")).toBeNull();
    expect(getSessionItem("temp")).toBeNull();
  });

  it("stores GitHub token in sessionStorage when sessionOnly is true and clears all Paliwanag storage", () => {
    writeGitHubToken("demo-token", true);
    expect(isGitHubTokenSessionOnly()).toBe(true);
    expect(readGitHubToken()).toBe("demo-token");
    expect(window.localStorage.getItem("paliwanag_github_pat")).toBeNull();
    expect(window.sessionStorage.getItem("paliwanag_github_pat")).toBe(
      "demo-token",
    );

    writeGitHubToken("demo-token-2", false);
    expect(isGitHubTokenSessionOnly()).toBe(false);
    expect(readGitHubToken()).toBe("demo-token-2");
    expect(window.localStorage.getItem("paliwanag_github_pat")).toBe(
      "demo-token-2",
    );

    writeGitHubToken("   ", false);
    expect(readGitHubToken()).toBe("");

    window.localStorage.setItem("paliwanag_ai_key_gemini", "test");
    window.sessionStorage.setItem("paliwanag_scan_cache::test", "{}");
    clearAllPaliwanagStorage();

    expect(readGitHubToken()).toBe("");
    expect(window.localStorage.getItem("paliwanag_ai_key_gemini")).toBeNull();
    expect(
      window.sessionStorage.getItem("paliwanag_scan_cache::test"),
    ).toBeNull();
  });

  it("handles storage exceptions safely without throwing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    expect(getStorageItem("theme")).toBeNull();
    expect(setStorageItem("theme", "light")).toBe(false);
    expect(removeStorageItem("theme")).toBe(false);
    expect(getSessionItem("temp")).toBeNull();
    expect(setSessionItem("temp", "1")).toBe(false);
    expect(removeSessionItem("temp")).toBe(false);
  });
});
