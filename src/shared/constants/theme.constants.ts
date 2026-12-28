import type { ThemeMode } from "@/shared/types/ui.types";

const STORAGE_KEY = "theme";
const DARK_CLASS_NAME = "dark";
const MEDIA_QUERY_DARK = "(prefers-color-scheme: dark)";
const MEDIA_QUERY_LIGHT = "(prefers-color-scheme: light)";

export const THEME_CONSTANTS = {
  STORAGE_KEY,
  DARK_CLASS_NAME,
  DEFAULT_THEME: "light" as ThemeMode,
  MEDIA_QUERY_DARK,
  MEDIA_QUERY_LIGHT,
  INIT_SCRIPT: `(function(){try{var s=window.localStorage.getItem("${STORAGE_KEY}");var t=s==="light"||s==="dark"?s:window.matchMedia&&window.matchMedia("${MEDIA_QUERY_DARK}").matches?"dark":"light";document.documentElement.classList.toggle("${DARK_CLASS_NAME}",t==="dark");}catch(e){document.documentElement.classList.remove("${DARK_CLASS_NAME}");}})();`,
} as const;
