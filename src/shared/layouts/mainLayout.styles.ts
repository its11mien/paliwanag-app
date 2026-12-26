export const MAIN_LAYOUT_STYLES = {
  ROOT: "flex min-h-screen flex-col bg-background text-foreground",
  SKIP_LINK:
    "sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground",
  MAIN: "mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 md:px-6 lg:px-8",
  FOOTER: "border-t border-tertiary/15 bg-background",
  FOOTER_INNER:
    "mx-auto w-full max-w-[1400px] px-4 py-6 text-sm text-tertiary md:px-6 lg:px-8",
} as const;
