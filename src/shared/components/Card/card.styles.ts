export const CARD_STYLES = {
  BASE: "rounded-lg bg-surface text-foreground transition-colors",
  VARIANTS: {
    default: "border border-line",
    elevated: "border border-line",
    outlined: "border border-foreground/20",
    subtle: "border border-line bg-background",
  },
  INTERACTIVE: "hover:border-primary/50 focus-within:border-primary",
  PADDING: {
    none: "",
    sm: "p-4",
    md: "p-5",
    lg: "p-6",
  },
  HEADER: "border-b border-line pb-3 mb-4",
  FOOTER: "border-t border-line pt-3 mt-4",
} as const;
