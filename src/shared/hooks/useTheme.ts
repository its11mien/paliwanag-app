"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { THEME_CONSTANTS } from "@/shared/constants/theme.constants";
import type { ThemeMode } from "@/shared/types/ui.types";
import { getStorageItem, setStorageItem } from "@/shared/utils/storage.utils";

const listeners = new Set<() => void>();

const notifyListeners = () => {
  listeners.forEach((listener) => listener());
};

const isValidTheme = (value: string | null): value is ThemeMode =>
  value === "light" || value === "dark";

const applyThemeToDocument = (theme: ThemeMode) => {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.classList.toggle(
    THEME_CONSTANTS.DARK_CLASS_NAME,
    theme === "dark",
  );
};

export const resolveTheme = (
  fallback: ThemeMode = THEME_CONSTANTS.DEFAULT_THEME,
): ThemeMode => {
  if (typeof window === "undefined") {
    return fallback;
  }

  const stored = getStorageItem(THEME_CONSTANTS.STORAGE_KEY);
  if (isValidTheme(stored)) {
    return stored;
  }

  if (typeof window.matchMedia === "function") {
    if (window.matchMedia(THEME_CONSTANTS.MEDIA_QUERY_DARK).matches) {
      return "dark";
    }
    if (window.matchMedia(THEME_CONSTANTS.MEDIA_QUERY_LIGHT).matches) {
      return "light";
    }
  }

  return fallback;
};

const subscribe = (onStoreChange: () => void): (() => void) => {
  listeners.add(onStoreChange);

  if (typeof window === "undefined") {
    return () => {
      listeners.delete(onStoreChange);
    };
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_CONSTANTS.STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);

  const darkMediaQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia(THEME_CONSTANTS.MEDIA_QUERY_DARK)
      : null;

  const handleMediaChange = () => {
    if (!isValidTheme(getStorageItem(THEME_CONSTANTS.STORAGE_KEY))) {
      onStoreChange();
    }
  };

  darkMediaQuery?.addEventListener?.("change", handleMediaChange);

  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", handleStorage);
    darkMediaQuery?.removeEventListener?.("change", handleMediaChange);
  };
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
  const externalTheme = useSyncExternalStore(
    subscribe,
    () => resolveTheme(defaultTheme),
    () => defaultTheme,
  );
  const [memoryTheme, setMemoryTheme] = useState<ThemeMode | null>(null);

  const theme = memoryTheme ?? externalTheme;

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    const persisted = setStorageItem(THEME_CONSTANTS.STORAGE_KEY, nextTheme);
    setMemoryTheme(persisted ? null : nextTheme);
    applyThemeToDocument(nextTheme);
    notifyListeners();
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
  }, [theme, setTheme]);

  return {
    theme,
    isDark: theme === "dark",
    setTheme,
    toggleTheme,
  };
};
