export const EXPLORER_STYLES = {
  INLINE_CARD:
    "flex flex-col overflow-hidden rounded-lg border border-line bg-surface",
  CANVAS_INLINE_HEIGHT: "h-[380px] md:h-[480px]",
  TOOLBAR:
    "flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2",
  SEGMENTED_GROUP:
    "inline-flex items-center rounded-md border border-line bg-surface-page p-0.5",
  SEGMENTED_ITEM:
    "min-h-[32px] rounded px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
  SEGMENTED_ACTIVE: "bg-surface-2 text-text-1",
  SEGMENTED_INACTIVE: "text-text-3 hover:text-text-1",
  HINT_BANNER:
    "pointer-events-none absolute left-3 top-3 z-20 rounded-md border border-line bg-surface/95 px-2.5 py-1 text-xs text-text-2 transition-opacity duration-250",
  EDGE_TOOLTIP:
    "pointer-events-none absolute right-3 top-3 z-20 max-w-xs rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs text-text-1",
  DETAILS_DESKTOP_OVERLAY:
    "pointer-events-auto absolute bottom-3 right-3 top-3 z-30 flex w-[380px] max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-lg",
  DETAILS_MOBILE_SHEET:
    "pointer-events-auto absolute inset-x-0 bottom-0 z-30 flex max-h-[45dvh] flex-col overflow-hidden rounded-t-xl border-t border-line bg-surface shadow-lg",
  STEP_BAR:
    "flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-3 py-2.5",
  CONTROLS_CLASS:
    "!border !border-line !bg-surface !shadow-none [&>button]:!h-9 [&>button]:!w-9 [&>button]:!border-line [&>button]:!bg-surface [&>button]:!text-text-1 [&>button:hover]:!bg-surface-2",
} as const;

export const EXPLORER_EDGE_COLORS = {
  DEFAULT: "var(--text-2)",
  ACTIVE: "var(--text-1)",
  MUTED: "var(--text-3)",
  RETRY: "var(--sem-amber-rule)",
  ERROR: "var(--sem-red-rule)",
  TABLE: "var(--sem-emerald-rule)",
} as const;
