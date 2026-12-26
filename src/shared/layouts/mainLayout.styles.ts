export const MAIN_LAYOUT_STYLES = {
  ROOT: "flex min-h-screen flex-col bg-background text-foreground",
  SKIP_LINK:
    "sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground",
  HEADER: "sticky top-0 z-40 border-b border-tertiary/15 bg-background/90 backdrop-blur-sm",
  HEADER_INNER: "mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6",
  MAIN: "mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6",
  FOOTER: "border-t border-tertiary/15 bg-background",
  FOOTER_INNER: "mx-auto w-full max-w-6xl px-4 py-6 text-sm text-tertiary sm:px-6",
} as const;
