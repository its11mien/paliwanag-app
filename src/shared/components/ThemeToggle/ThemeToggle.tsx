"use client";

import { FiMoon, FiSun } from "react-icons/fi";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { useTheme } from "@/shared/hooks/useTheme";
import { cn } from "@/shared/utils/cn.utils";
import { THEME_TOGGLE_STYLES } from "./themeToggle.styles";

export interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();

  const ariaLabel = isDark
    ? UI_CONSTANTS.THEME_SWITCH_TO_LIGHT_LABEL
    : UI_CONSTANTS.THEME_SWITCH_TO_DARK_LABEL;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={ariaLabel}
      aria-pressed={isDark}
      className={cn(THEME_TOGGLE_STYLES.BASE, className)}
    >
      {isDark ? (
        <FiSun aria-hidden="true" className={THEME_TOGGLE_STYLES.ICON} />
      ) : (
        <FiMoon aria-hidden="true" className={THEME_TOGGLE_STYLES.ICON} />
      )}
    </button>
  );
}
