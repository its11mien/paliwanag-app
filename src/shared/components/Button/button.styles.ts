export const BUTTON_STYLES = {
  BASE: "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  FULL_WIDTH: "w-full",
  VARIANTS: {
    primary: "bg-primary text-primary-foreground hover:opacity-90 active:opacity-85",
    secondary: "bg-secondary text-white hover:opacity-90 dark:bg-accent/15 dark:text-accent dark:hover:bg-accent/25",
    accent: "bg-accent text-secondary hover:opacity-90",
    outline: "border border-tertiary/35 bg-background text-foreground hover:border-primary hover:text-primary",
    ghost: "bg-transparent text-foreground hover:bg-primary/10 hover:text-primary",
    danger: "bg-danger text-white hover:opacity-90",
    pill: "rounded-full border border-primary/25 bg-primary/8 text-primary hover:border-primary/50 hover:bg-primary/15 dark:border-[#5EE6B0]/30 dark:bg-[#5EE6B0]/10 dark:text-[#5EE6B0] dark:hover:border-[#5EE6B0]/55 dark:hover:bg-[#5EE6B0]/20",
  },
  SIZES: {
    xs: "h-7 px-2.5 text-[11px]",
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-12 px-5 text-base",
    icon: "h-9 w-9 p-0",
  },
  ICON_SLOT: "inline-flex shrink-0 items-center",
} as const;
