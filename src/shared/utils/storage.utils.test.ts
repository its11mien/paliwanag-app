import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getStorageItem,
  removeStorageItem,
  setStorageItem,
} from "./storage.utils";

describe("storage.utils", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("writes, reads, and removes values in localStorage", () => {
    expect(getStorageItem("theme")).toBeNull();

    expect(setStorageItem("theme", "dark")).toBe(true);
    expect(getStorageItem("theme")).toBe("dark");

    expect(removeStorageItem("theme")).toBe(true);
    expect(getStorageItem("theme")).toBeNull();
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
  });
});
