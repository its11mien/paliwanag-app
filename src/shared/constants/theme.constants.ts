import type { ThemeMode } from "@/shared/types/ui.types";

export const THEME_CONSTANTS = {
  STORAGE_KEY: "paliwanag-theme",
  DARK_CLASS_NAME: "dark",
  DEFAULT_THEME: "light" as ThemeMode,
  MEDIA_QUERY_DARK: "(prefers-color-scheme: dark)",
} as const;
