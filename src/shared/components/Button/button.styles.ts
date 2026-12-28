export const BUTTON_STYLES = {
  BASE: "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  FULL_WIDTH: "w-full",
  VARIANTS: {
    primary:
      "bg-foreground text-surface hover:opacity-90 active:opacity-85 dark:bg-primary dark:text-primary-foreground",
    secondary:
      "border border-line bg-surface text-foreground hover:border-primary/50 hover:text-primary",
    accent:
      "bg-foreground text-surface hover:opacity-90 dark:bg-primary dark:text-primary-foreground",
    outline:
      "border border-line bg-surface text-foreground hover:border-primary/60 hover:text-primary",
    ghost:
      "bg-transparent text-foreground hover:bg-foreground/[0.05] dark:hover:bg-white/[0.06]",
    danger: "bg-danger text-white hover:opacity-90",
    pill: "rounded-md border border-line bg-surface text-tertiary hover:border-primary/50 hover:text-foreground",
  },
  SIZES: {
    xs: "min-h-[36px] px-3 text-xs",
    sm: "min-h-[40px] px-3.5 text-sm",
    md: "min-h-[44px] px-4 text-sm",
    lg: "min-h-[48px] px-5 text-base",
    icon: "h-11 w-11 p-0",
  },
  ICON_SLOT: "inline-flex shrink-0 items-center",
} as const;
