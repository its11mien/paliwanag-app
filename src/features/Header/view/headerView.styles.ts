export const HEADER_VIEW_STYLES = {
  HEADER:
    "sticky top-0 z-50 w-full border-b border-tertiary/20 bg-background/85 backdrop-blur-md transition-colors dark:border-tertiary/25",
  CONTAINER:
    "mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 md:px-6 lg:px-8",
  BRAND_LINK:
    "inline-flex items-center gap-0.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  LOGO_IMAGE: "block shrink-0",
  WORDMARK:
    "-ml-1.5 -mt-0.5 text-xl font-semibold leading-none tracking-tight text-foreground lowercase",
  RIGHT_GROUP: "flex items-center gap-4 sm:gap-6",
  NAV_LIST: "flex items-center gap-4 sm:gap-6",
  NAV_LINK_BASE:
    "rounded-md py-1 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  NAV_LINK_ACTIVE: "text-primary font-medium",
  NAV_LINK_INACTIVE:
    "text-tertiary hover:text-foreground dark:text-foreground/70 dark:hover:text-foreground",
} as const;
