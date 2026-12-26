export const BADGE_STYLES = {
  BASE: "inline-flex items-center gap-1.5 rounded-full font-medium leading-none tracking-tight",
  SIZES: {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-xs",
  },
  TONES: {
    primary: "bg-primary/12 text-primary",
    secondary: "bg-secondary text-white dark:bg-accent/15 dark:text-accent",
    accent: "bg-accent/25 text-secondary dark:text-accent",
    neutral: "bg-tertiary/15 text-tertiary dark:text-foreground/80",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
  },
  DOT_BASE: "h-1.5 w-1.5 rounded-full bg-current",
} as const;
