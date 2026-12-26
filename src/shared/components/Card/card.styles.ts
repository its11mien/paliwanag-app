export const CARD_STYLES = {
  BASE: "rounded-xl bg-background text-foreground transition-colors",
  VARIANTS: {
    default: "border border-tertiary/20 shadow-xs",
    elevated: "border border-tertiary/15 shadow-md",
    outlined: "border border-tertiary/35",
    subtle: "border border-tertiary/15 bg-primary/[0.03] dark:bg-accent/[0.04]",
  },
  INTERACTIVE: "hover:border-primary/60 focus-within:border-primary",
  PADDING: {
    none: "",
    sm: "p-3",
    md: "p-5",
    lg: "p-6",
  },
  HEADER: "border-b border-tertiary/15 pb-3 mb-4",
  FOOTER: "border-t border-tertiary/15 pt-3 mt-4",
} as const;
