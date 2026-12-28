import { createElement } from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HEADER_CONSTANTS } from "@/features/Header/model/constants/headerView.constants";
import { THEME_CONSTANTS } from "@/shared/constants/theme.constants";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { HeaderView } from "./HeaderView";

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

describe("HeaderView", () => {
  const createdSections: HTMLElement[] = [];
  let triggerObserver: ((entries: IntersectionObserverEntry[]) => void) | null =
    null;
  const originalIntersectionObserver = globalThis.IntersectionObserver;

  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    document.documentElement.classList.remove(THEME_CONSTANTS.DARK_CLASS_NAME);
    triggerObserver = null;

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "";
      readonly scrollMargin: string = "0px";
      readonly thresholds: ReadonlyArray<number> = [];
      readonly disconnect = vi.fn();
      readonly observe = vi.fn();
      readonly unobserve = vi.fn();
      readonly takeRecords = vi.fn(() => []);

      constructor(callback: IntersectionObserverCallback) {
        triggerObserver = (entries) => {
          callback(entries, this);
        };
      }
    }

    globalThis.IntersectionObserver = MockIntersectionObserver;

    HEADER_CONSTANTS.SECTION_IDS.forEach((id) => {
      const section = document.createElement("section");
      section.id = id;
      section.scrollIntoView = vi.fn();
      document.body.appendChild(section);
      createdSections.push(section);
    });
  });

  afterEach(() => {
    createdSections.forEach((section) => section.remove());
    createdSections.length = 0;
    globalThis.IntersectionObserver = originalIntersectionObserver;
    vi.restoreAllMocks();
  });

  it("renders the brand link, navigation links, and theme toggle button", () => {
    render(createElement(HeaderView));

    expect(screen.getByRole("banner")).toBeInTheDocument();

    const brandLink = screen.getByRole("link", {
      name: HEADER_CONSTANTS.BRAND.ARIA_LABEL,
    });
    expect(brandLink).toHaveAttribute("href", HEADER_CONSTANTS.BRAND.HREF);
    expect(brandLink).toHaveTextContent(HEADER_CONSTANTS.BRAND.WORDMARK);

    expect(
      screen.getByRole("navigation", { name: HEADER_CONSTANTS.NAV_ARIA_LABEL }),
    ).toBeInTheDocument();

    HEADER_CONSTANTS.NAV_ITEMS.forEach((item) => {
      const link = screen.getByRole("link", { name: item.label });
      expect(link).toHaveAttribute("href", item.href);
    });

    expect(
      screen.getAllByRole("button", {
        name: UI_CONSTANTS.THEME_SWITCH_TO_DARK_LABEL,
      })[0],
    ).toBeInTheDocument();
  });

  it("highlights the clicked nav link, smooth-scrolls to its section, and updates the URL hash", async () => {
    const user = userEvent.setup();
    render(createElement(HeaderView));

    const privacyLink = screen.getByRole("link", { name: "Privacy" });
    const privacySection = document.getElementById("privacy")!;

    await user.click(privacyLink);

    expect(privacyLink).toHaveAttribute("aria-current", "location");
    expect(
      screen.getByRole("link", { name: "How it works" }),
    ).not.toHaveAttribute("aria-current");
    expect(privacySection.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
    expect(window.location.hash).toBe("#privacy");
  });

  it("updates the active nav link when scroll spy reports an intersecting section", () => {
    render(createElement(HeaderView));

    const faqSection = document.getElementById("faq")!;

    act(() => {
      triggerObserver?.([createIntersectionEntry(faqSection, true, 0.9)]);
    });

    expect(screen.getByRole("link", { name: "FAQ" })).toHaveAttribute(
      "aria-current",
      "location",
    );
  });

  it("toggles light and dark mode via the header theme button", async () => {
    const user = userEvent.setup();
    render(createElement(HeaderView));

    const lightModeToggle = screen.getAllByRole("button", {
      name: UI_CONSTANTS.THEME_SWITCH_TO_DARK_LABEL,
    })[0];
    expect(
      document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME),
    ).toBe(false);

    await user.click(lightModeToggle);

    expect(
      screen.getAllByRole("button", {
        name: UI_CONSTANTS.THEME_SWITCH_TO_LIGHT_LABEL,
      })[0],
    ).toBeInTheDocument();
    expect(
      document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME),
    ).toBe(true);
    expect(window.localStorage.getItem(THEME_CONSTANTS.STORAGE_KEY)).toBe("dark");
  });
});
