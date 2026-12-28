import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearDemoTourSession,
  DEMO_TOUR_SESSION_KEY,
  readDemoTourSession,
  startDemoTourSession,
  updateDemoTourStep,
} from "./tourSession.utils";

describe("tourSession.utils", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts, reads, updates, and clears tour session state", () => {
    expect(readDemoTourSession()).toBeNull();

    // Updating when no active session does nothing
    updateDemoTourStep(2);
    expect(readDemoTourSession()).toBeNull();

    startDemoTourSession(0);
    expect(readDemoTourSession()).toEqual({ active: true, step: 0 });

    updateDemoTourStep(3);
    expect(readDemoTourSession()).toEqual({ active: true, step: 3 });

    clearDemoTourSession();
    expect(readDemoTourSession()).toBeNull();
  });

  it("handles malformed JSON, invalid shapes, and storage exceptions safely", () => {
    window.sessionStorage.setItem(DEMO_TOUR_SESSION_KEY, "{bad-json");
    expect(readDemoTourSession()).toBeNull();

    window.sessionStorage.setItem(
      DEMO_TOUR_SESSION_KEY,
      JSON.stringify({ active: "yes", step: -5 }),
    );
    expect(readDemoTourSession()).toBeNull();

    window.sessionStorage.setItem(
      DEMO_TOUR_SESSION_KEY,
      JSON.stringify({ active: true, step: -2 }),
    );
    expect(readDemoTourSession()).toEqual({ active: true, step: 0 });

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Quota");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("Blocked");
    });

    expect(readDemoTourSession()).toBeNull();
    expect(() => startDemoTourSession(1)).not.toThrow();
    expect(() => updateDemoTourStep(2)).not.toThrow();
    expect(() => clearDemoTourSession()).not.toThrow();
  });
});
