export const SPINNER_STYLES = {
  WRAPPER: "inline-flex items-center justify-center",
  ICON: "animate-spin rounded-full border-2 border-current border-t-transparent",
  SIZES: {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-7 w-7",
  },
  TONES: {
    primary: "text-primary",
    accent: "text-accent",
    current: "text-current",
  },
  SR_ONLY: "sr-only",
} as const;
