export const MODAL_STYLES = {
  BACKDROP:
    "fixed inset-0 z-50 flex items-center justify-center bg-secondary/70 p-4 md:backdrop-blur-xs",
  PANEL:
    "relative flex w-full flex-col rounded-2xl border border-tertiary/25 bg-background text-foreground shadow-xl focus:outline-none",
  SIZES: {
    sm: "max-w-sm",
    md: "max-w-lg",
    lg: "max-w-2xl",
  },
  HEADER: "flex items-start justify-between gap-4 border-b border-tertiary/15 px-6 py-4",
  TITLE_GROUP: "space-y-1",
  TITLE: "text-lg font-semibold text-foreground",
  DESCRIPTION: "text-sm text-tertiary",
  CLOSE_BUTTON:
    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-tertiary transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
  BODY: "px-6 py-5",
  FOOTER:
    "flex items-center justify-end gap-2 border-t border-tertiary/15 px-6 py-4",
} as const;
