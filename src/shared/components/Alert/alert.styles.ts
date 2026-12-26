export const ALERT_STYLES = {
  BASE: "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
  TONES: {
    info: "border-primary/25 bg-primary/10 text-foreground",
    success: "border-success/25 bg-success-soft text-success",
    warning: "border-warning/25 bg-warning-soft text-warning",
    danger: "border-danger/25 bg-danger-soft text-danger",
  },
  ICON: "mt-0.5 inline-flex shrink-0 items-center text-base",
  BODY: "min-w-0 flex-1 space-y-1",
  TITLE: "font-semibold leading-5",
  CONTENT: "leading-5 opacity-90",
  DISMISS:
    "ml-auto inline-flex shrink-0 items-center justify-center rounded-md p-1 opacity-75 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
} as const;
