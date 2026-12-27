import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HEADER_CONSTANTS } from "@/features/Header/model/constants/headerView.constants";
import { useActiveSection } from "./useActiveSection";

interface MockObserverRecord {
  instance: IntersectionObserver;
  callback: IntersectionObserverCallback;
  observed: Element[];
  disconnect: ReturnType<typeof vi.fn>;
}

const createEmptyRect = (): DOMRectReadOnly => ({
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  toJSON: () => ({}),
});

const createIntersectionEntry = (
  target: Element,
  isIntersecting: boolean,
  intersectionRatio: number,
): IntersectionObserverEntry => ({
  target,
  isIntersecting,
  intersectionRatio,
  boundingClientRect: createEmptyRect(),
  intersectionRect: createEmptyRect(),
  rootBounds: null,
  time: 0,
});

describe("useActiveSection", () => {
  const createdSections: HTMLElement[] = [];
  let observerRecord: MockObserverRecord | null = null;
  const originalIntersectionObserver = globalThis.IntersectionObserver;

  const mountSections = () => {
    HEADER_CONSTANTS.SECTION_IDS.forEach((id) => {
      const section = document.createElement("section");
      section.id = id;
      section.scrollIntoView = vi.fn();
      document.body.appendChild(section);
      createdSections.push(section);
    });
  };

  beforeEach(() => {
    window.history.replaceState(null, "", "/");
    observerRecord = null;

    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "";
      readonly scrollMargin: string = "0px";
      readonly thresholds: ReadonlyArray<number> = [];
      private readonly observed: Element[] = [];
      readonly disconnect = vi.fn();
      readonly unobserve = vi.fn();
      readonly takeRecords = vi.fn(() => []);

      constructor(callback: IntersectionObserverCallback) {
        observerRecord = {
          instance: this,
          callback,
          observed: this.observed,
          disconnect: this.disconnect,
        };
      }

      observe(target: Element) {
        this.observed.push(target);
      }
    }

    globalThis.IntersectionObserver = MockIntersectionObserver;
  });

  afterEach(() => {
    createdSections.forEach((section) => section.remove());
    createdSections.length = 0;
    globalThis.IntersectionObserver = originalIntersectionObserver;
    vi.restoreAllMocks();
  });

  it("initializes from a valid URL hash and ignores unrecognized hashes", () => {
    window.history.replaceState(null, "", "#privacy");

    const { result } = renderHook(() => useActiveSection());
    expect(result.current.activeSection).toBe("privacy");

    window.history.replaceState(null, "", "#unknown");
    const { result: emptyResult } = renderHook(() => useActiveSection());
    expect(emptyResult.current.activeSection).toBeNull();
  });

  it("tracks the most prominent intersecting section via IntersectionObserver and disconnects on unmount", () => {
    mountSections();

    const { result, unmount } = renderHook(() => useActiveSection());

    expect(observerRecord?.observed.map((el) => el.id)).toEqual(
      HEADER_CONSTANTS.SECTION_IDS,
    );

    const howItWorks = document.getElementById("how-it-works")!;
    const privacy = document.getElementById("privacy")!;

    act(() => {
      observerRecord?.callback(
        [
          createIntersectionEntry(howItWorks, true, 0.35),
          createIntersectionEntry(privacy, true, 0.75),
        ],
        observerRecord.instance,
      );
    });

    expect(result.current.activeSection).toBe("privacy");

    act(() => {
      observerRecord?.callback(
        [createIntersectionEntry(privacy, false, 0)],
        observerRecord.instance,
      );
    });

    expect(result.current.activeSection).toBe("how-it-works");

    unmount();
    expect(observerRecord?.disconnect).toHaveBeenCalledTimes(1);
  });

  it("smooth-scrolls to the target section and updates the URL hash on click", () => {
    mountSections();
    const pushStateSpy = vi.spyOn(window.history, "pushState");
    const sampleSection = document.getElementById("sample")!;
    const sampleItem = HEADER_CONSTANTS.NAV_ITEMS[2];

    const { result } = renderHook(() => useActiveSection());
    const preventDefault = vi.fn();

    act(() => {
      result.current.handleNavClick({ preventDefault }, sampleItem);
    });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(result.current.activeSection).toBe("sample");
    expect(sampleSection.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
    expect(pushStateSpy).toHaveBeenCalledWith(null, "", "#sample");
    expect(window.location.hash).toBe("#sample");
  });

  it("updates activeSection when hashchange fires and handles missing IntersectionObserver", () => {
    // @ts-expect-error simulating browser without IntersectionObserver
    globalThis.IntersectionObserver = undefined;

    const { result } = renderHook(() => useActiveSection());

    act(() => {
      window.history.replaceState(null, "", "#sample");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

    expect(result.current.activeSection).toBe("sample");
  });
});
