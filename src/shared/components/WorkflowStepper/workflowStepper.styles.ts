export const WORKFLOW_STEPPER_STYLES = {
  BAR: "w-full border-b border-tertiary/20 bg-background/85 backdrop-blur-xs transition-colors dark:border-tertiary/25",
  CONTAINER:
    "mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 overflow-x-auto px-4 md:px-6 lg:px-8",
  NAV: "flex shrink-0 items-center",
  LIST: "flex items-center gap-1.5 sm:gap-2",
  ITEM: "flex items-center gap-1.5 sm:gap-2",
  SEPARATOR: "h-4 w-4 shrink-0 text-tertiary/50 dark:text-foreground/35",
  STEP_BASE:
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
  STEP_ACTIVE: "bg-primary font-semibold text-primary-foreground shadow-xs",
  STEP_COMPLETED: "text-foreground",
  STEP_COMPLETED_BUTTON:
    "text-foreground hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer",
  STEP_UPCOMING: "text-tertiary dark:text-foreground/50",
  ICON_BASE: "h-4 w-4 shrink-0",
  ICON_COMPLETED: "text-success dark:text-[#5EE6B0]",
  ICON_UPCOMING: "text-tertiary/60 dark:text-foreground/35",
  RIGHT_GROUP: "flex shrink-0 items-center gap-2.5",
  REPO_LABEL:
    "whitespace-nowrap font-mono text-xs text-secondary sm:text-sm dark:text-foreground/80",
} as const;
