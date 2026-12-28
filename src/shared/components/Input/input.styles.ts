export const INPUT_STYLES = {
  FIELD: "flex w-full flex-col gap-1.5",
  LABEL: "text-sm font-medium text-foreground",
  REQUIRED_MARK: "ml-0.5 text-danger",
  CONTROL_WRAPPER:
    "flex w-full items-center gap-2 rounded-lg border bg-surface text-foreground transition-colors focus-within:ring-2 focus-within:ring-offset-1 focus-within:ring-offset-background",
  CONTROL_DEFAULT:
    "border-line focus-within:border-primary focus-within:ring-primary/30",
  CONTROL_ERROR:
    "border-danger focus-within:border-danger focus-within:ring-danger/30",
  CONTROL_DISABLED: "cursor-not-allowed opacity-60",
  SIZES: {
    sm: "min-h-[44px] sm:min-h-[40px] px-3 text-base sm:text-sm",
    md: "min-h-[44px] px-3.5 text-base sm:text-sm",
    lg: "min-h-[48px] px-4 text-base",
  },
  INPUT:
    "w-full min-w-0 bg-transparent text-foreground placeholder:text-tertiary focus:outline-none disabled:cursor-not-allowed",
  MONOSPACE: "font-mono",
  ADDON: "inline-flex shrink-0 items-center text-tertiary",
  HINT: "text-xs text-tertiary",
  ERROR: "text-xs font-medium text-danger",
} as const;
