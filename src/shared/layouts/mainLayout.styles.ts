export const MAIN_LAYOUT_STYLES = {
  ROOT: "flex min-h-screen flex-col bg-background text-foreground",
  SKIP_LINK:
    "sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground",
  MAIN: "w-full flex-1",
} as const;
