export const WORKFLOW_STEPPER_STYLES = {
  BAR: "w-full border-b border-line bg-surface transition-colors",
  CONTAINER:
    "mx-auto flex max-w-[1400px] flex-col gap-2 px-5 py-3 md:h-14 md:flex-row md:items-center md:justify-between md:py-0 md:px-8 xl:px-10",
  MOBILE_ROW: "flex items-center justify-between gap-3 md:hidden",
  MOBILE_TEXT: "text-xs font-medium text-foreground",
  MOBILE_PROGRESS_TRACK: "h-1 w-full overflow-hidden rounded-full bg-line md:hidden",
  MOBILE_PROGRESS_FILL: "h-full bg-primary transition-all duration-300",
  NAV: "hidden shrink-0 items-center md:flex",
  LIST: "flex items-center gap-2",
  ITEM: "flex items-center gap-2",
  SEPARATOR: "h-3.5 w-3.5 shrink-0 text-tertiary/60",
  STEP_BASE:
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors",
  STEP_ACTIVE: "bg-primary/10 text-primary",
  STEP_COMPLETED: "text-foreground",
  STEP_COMPLETED_BUTTON:
    "text-foreground hover:bg-foreground/[0.05] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
  STEP_UPCOMING: "text-tertiary",
  ICON_BASE: "h-4 w-4 shrink-0",
  ICON_COMPLETED: "text-primary",
  ICON_UPCOMING: "text-tertiary/60",
  RIGHT_GROUP: "flex shrink-0 items-center gap-2.5",
  REPO_LABEL: "truncate font-mono text-xs text-tertiary sm:text-sm",
} as const;
