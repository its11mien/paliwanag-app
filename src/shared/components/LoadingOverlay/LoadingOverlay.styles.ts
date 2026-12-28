export const LOADING_OVERLAY_STYLES = {
  BACKDROP:
    "fixed inset-0 z-[110] flex items-center justify-center bg-foreground/45 p-4 dark:bg-black/70",
  CARD: "w-full max-w-md rounded-lg border border-line bg-surface p-6 text-foreground",
  HEADER: "flex items-center gap-3.5",
  SPINNER_WRAP:
    "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-background text-primary",
  TITLE: "font-serif text-lg font-medium tracking-tight text-foreground",
  SUBTITLE: "mt-0.5 text-sm text-tertiary",
  STEPS_LIST: "mt-5 space-y-2.5 border-t border-line pt-4",
  STEP_ROW: "flex items-center gap-2.5 text-sm transition-colors",
  STEP_COMPLETED: "text-primary",
  STEP_ACTIVE: "font-medium text-foreground",
  STEP_UPCOMING: "text-tertiary/70",
  STEP_ICON_COMPLETED:
    "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary",
  STEP_ICON_ACTIVE:
    "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-primary bg-primary/10",
  STEP_ICON_UPCOMING:
    "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line",
  STEP_DOT_ACTIVE: "h-2 w-2 rounded-full bg-primary",
  STEP_DOT_UPCOMING: "h-1.5 w-1.5 rounded-full bg-tertiary/40",
  FOOTER: "mt-5 flex justify-end border-t border-line pt-4",
} as const;
