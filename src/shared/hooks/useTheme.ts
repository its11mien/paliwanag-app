"use client";

import { useCallback, useEffect, useState } from "react";
import { THEME_CONSTANTS } from "@/shared/constants/theme.constants";
import type { ThemeMode } from "@/shared/types/ui.types";

const isValidTheme = (value: string | null): value is ThemeMode =>
  value === "light" || value === "dark";

const resolveInitialTheme = (fallback: ThemeMode): ThemeMode => {
  if (typeof window === "undefined") {
    return fallback;
  }

  try {
    const stored = window.localStorage.getItem(THEME_CONSTANTS.STORAGE_KEY);
    if (isValidTheme(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }

  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia(THEME_CONSTANTS.MEDIA_QUERY_DARK).matches
  ) {
    return "dark";
  }

  return fallback;
};

export interface UseThemeResult {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (nextTheme: ThemeMode) => void;
  toggleTheme: () => void;
}

export const useTheme = (
  defaultTheme: ThemeMode = THEME_CONSTANTS.DEFAULT_THEME,
): UseThemeResult => {
  const [theme, setThemeState] = useState<ThemeMode>(() =>
    resolveInitialTheme(defaultTheme),
  );

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle(
        THEME_CONSTANTS.DARK_CLASS_NAME,
        theme === "dark",
      );
    }

    try {
      window.localStorage.setItem(THEME_CONSTANTS.STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors in restricted environments.
    }
  }, [theme]);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => (current === "dark" ? "light" : "dark"));
  }, []);

  return {
    theme,
    isDark: theme === "dark",
    setTheme,
    toggleTheme,
  };
};
