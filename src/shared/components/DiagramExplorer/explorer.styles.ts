export const EXPLORER_STYLES = {
  INLINE_CARD:
    "@container flex flex-col overflow-hidden rounded-xl border border-line bg-surface",
  CANVAS_INLINE_HEIGHT: "h-[400px] @[900px]:h-[480px]",
  TOOLBAR_INLINE:
    "flex h-12 flex-nowrap items-center justify-between gap-2 border-b border-line bg-surface px-3 text-[13px]",
  TOOLBAR_FULL:
    "flex h-14 flex-nowrap items-center justify-between gap-3 border-b border-line bg-surface px-4 text-[14px]",
  CONTEXT_STRIP:
    "flex h-10 items-center justify-between gap-4 border-b border-line bg-surface-page px-3 text-[13px] text-text-2",
  SEGMENTED_GROUP:
    "inline-flex shrink-0 items-center rounded-md border border-line bg-surface-page p-0.5",
  SEGMENTED_ITEM:
    "inline-flex h-7 items-center whitespace-nowrap rounded px-2.5 text-[13px] font-semibold transition-colors cursor-pointer",
  SEGMENTED_ITEM_FULL:
    "inline-flex h-8 items-center whitespace-nowrap rounded px-3 text-[14px] font-semibold transition-colors cursor-pointer",
  SEGMENTED_ACTIVE: "bg-surface-2 text-text-1",
  SEGMENTED_INACTIVE: "text-text-3 hover:text-text-1",
  HINT_BANNER:
    "pointer-events-none absolute left-3 top-3 z-20 rounded-md border border-line bg-surface/95 px-2.5 py-1 text-xs text-text-2 transition-opacity duration-250",
  EDGE_TOOLTIP:
    "pointer-events-none absolute right-3 top-3 z-20 max-w-xs rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs text-text-1",
  DETAILS_DESKTOP_OVERLAY:
    "pointer-events-auto absolute bottom-0 right-0 top-0 z-30 flex w-[400px] max-w-[calc(100%-1rem)] flex-col overflow-hidden border-l border-line bg-surface shadow-lg",
  DETAILS_MOBILE_SHEET:
    "pointer-events-auto absolute inset-x-0 bottom-0 z-30 flex max-h-[50dvh] flex-col overflow-hidden rounded-t-2xl border-t border-line bg-surface shadow-lg",
  POPOVER_CARD:
    "pointer-events-auto absolute z-30 flex w-[320px] max-w-[calc(100%-1.5rem)] max-h-[260px] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-lg",
  STEP_BAR_INLINE:
    "flex min-h-16 flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-3 py-2",
  STEP_BAR_FULL:
    "flex min-h-[72px] flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-4 py-2.5",
  CANVAS_CONTROLS_STACK:
    "pointer-events-auto absolute bottom-3 left-3 z-20 flex flex-col overflow-hidden rounded-lg border border-line bg-surface",
  CANVAS_CONTROL_BTN:
    "flex h-9 w-9 items-center justify-center border-b border-line last:border-b-0 bg-surface text-text-1 transition-colors hover:bg-surface-2 cursor-pointer",
} as const;

export const EXPLORER_EDGE_COLORS = {
  DEFAULT: "var(--text-2)",
  ACTIVE: "var(--text-1)",
  FLOW_PULSE: "var(--color-primary)",
  MUTED: "var(--text-3)",
  RETRY: "var(--sem-amber-rule)",
  ERROR: "var(--sem-red-rule)",
  TABLE: "var(--sem-emerald-rule)",
} as const;
