"use client";

import { FiMoon, FiSun } from "react-icons/fi";
import { Button } from "@/shared/components/Button/Button";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { useTheme } from "@/shared/hooks/useTheme";
import type { ComponentSize } from "@/shared/types/ui.types";
import { cn } from "@/shared/utils/cn";
import { THEME_TOGGLE_STYLES } from "./themeToggle.styles";

export interface ThemeToggleProps {
  size?: ComponentSize;
  className?: string;
}

export function ThemeToggle({ size = "sm", className }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();

  const ariaLabel = isDark
    ? UI_CONSTANTS.THEME_SWITCH_TO_LIGHT_LABEL
    : UI_CONSTANTS.THEME_SWITCH_TO_DARK_LABEL;

  return (
    <Button
      variant="ghost"
      size={size}
      onClick={toggleTheme}
      aria-label={ariaLabel}
      aria-pressed={isDark}
      className={cn(THEME_TOGGLE_STYLES.BASE, className)}
    >
      {isDark ? <FiSun aria-hidden="true" /> : <FiMoon aria-hidden="true" />}
    </Button>
  );
}
