export const BADGE_STYLES = {
  BASE: "inline-flex items-center gap-1.5 rounded-md border font-medium leading-none tracking-tight",
  SIZES: {
    sm: "px-2 py-1 text-xs",
    md: "px-2.5 py-1 text-xs",
  },
  TONES: {
    primary: "border-primary/25 bg-primary/10 text-primary",
    secondary: "border-line bg-surface text-foreground",
    accent:
      "border-highlight/50 bg-highlight-soft text-foreground dark:border-highlight/35",
    neutral: "border-line bg-surface text-tertiary",
    success:
      "border-highlight/60 bg-highlight-soft text-foreground dark:border-primary/35 dark:bg-primary/12 dark:text-primary",
    warning: "border-warning/30 bg-warning-soft text-warning",
    danger: "border-danger/30 bg-danger-soft text-danger",
  },
  DOT_BASE: "h-1.5 w-1.5 rounded-full bg-current",
} as const;
