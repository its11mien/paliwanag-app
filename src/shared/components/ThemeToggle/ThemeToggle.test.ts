import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_CONSTANTS } from "@/shared/constants/theme.constants";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { ThemeToggle } from "./ThemeToggle";

describe("ThemeToggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove(THEME_CONSTANTS.DARK_CLASS_NAME);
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
  });

  it("starts in dark mode by default and toggles to light mode and back", async () => {
    const user = userEvent.setup();

    render(createElement(ThemeToggle));

    const toggleButton = screen.getByRole("button", {
      name: UI_CONSTANTS.THEME_SWITCH_TO_LIGHT_LABEL,
    });
    expect(toggleButton).toHaveAttribute("aria-pressed", "true");
    expect(
      document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME),
    ).toBe(true);

    await user.click(toggleButton);

    const lightModeButton = screen.getByRole("button", {
      name: UI_CONSTANTS.THEME_SWITCH_TO_DARK_LABEL,
    });
    expect(lightModeButton).toHaveAttribute("aria-pressed", "false");
    expect(window.localStorage.getItem(THEME_CONSTANTS.STORAGE_KEY)).toBe("light");
    expect(
      document.documentElement.classList.contains(THEME_CONSTANTS.DARK_CLASS_NAME),
    ).toBe(false);

    await user.click(lightModeButton);

    expect(
      screen.getByRole("button", {
        name: UI_CONSTANTS.THEME_SWITCH_TO_LIGHT_LABEL,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem(THEME_CONSTANTS.STORAGE_KEY)).toBe("dark");
  });
});
