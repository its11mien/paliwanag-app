export const DATA_FLOW_DIAGRAM_STYLES = {
  WRAPPER: "space-y-4",
  CANVAS_SHELL:
    "relative min-h-[380px] h-[380px] w-full overflow-hidden rounded-lg border border-line bg-surface-page lg:min-h-[480px] lg:h-[480px]",
  TOP_BAR:
    "pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2",
  HINT_PILL:
    "inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-1 px-2.5 py-1 text-xs font-medium text-text-3",
  RESET_BUTTON:
    "pointer-events-auto inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-1 px-2.5 py-1 text-xs font-medium text-text-1 transition-colors hover:border-text-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-2 cursor-pointer",
  HOVER_TOOLTIP:
    "pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-1 px-3 py-2 text-xs",
  HOVER_TOOLTIP_SUMMARY: "text-text-1",
  HOVER_TOOLTIP_FILE:
    "shrink-0 rounded border border-line bg-surface-2 px-2 py-0.5 font-mono text-xs font-medium text-text-2",
  NODE_BASE:
    "group relative flex w-[250px] min-h-[76px] items-center gap-2.5 rounded-lg border bg-surface-2 px-3.5 py-3 text-left cursor-pointer",
  NODE_DEFAULT: "border-line hover:border-text-2",
  NODE_HIGHLIGHTED: "border-text-2 ring-2 ring-line",
  NODE_SELECTED: "border-text-1 ring-2 ring-text-2/30",
  NODE_ICON_WRAP:
    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border",
  NODE_TITLE: "truncate text-sm font-semibold text-text-1",
  NODE_SUBTITLE: "truncate text-xs text-text-3",
  HANDLE:
    "!h-2 !w-2 !border-2 !border-surface-2 !bg-text-3",
  DETAIL_PANEL:
    "rounded-lg border border-line bg-surface-1 p-5 transition-colors",
  DETAIL_HEADER: "flex flex-wrap items-start justify-between gap-3",
  DETAIL_TITLE_ROW: "flex items-center gap-2.5",
  DETAIL_TITLE: "text-base font-semibold text-text-1",
  DETAIL_SUBTITLE: "text-xs text-text-3",
  DETAIL_CLOSE_BTN:
    "inline-flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface-page text-text-3 transition-colors hover:border-text-2 hover:text-text-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-2 cursor-pointer",
  DETAIL_META_ROW: "mt-3 flex flex-wrap items-center gap-2",
  DETAIL_FILE_PILL:
    "inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-page px-2 py-0.5 font-mono text-xs font-medium text-text-2",
  DETAIL_EXPLANATION:
    "mt-3 text-sm leading-relaxed text-text-2 sm:text-base",
  DETAIL_CODE_WRAP:
    "mt-4 overflow-hidden rounded-md border border-line bg-[#14201A] dark:bg-[#0B0F0E]",
  DETAIL_CODE_HEADER:
    "flex items-center justify-between border-b border-white/10 px-3 py-1.5 font-mono text-xs text-[#E7ECEA]/80",
  DETAIL_CODE_PRE:
    "overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-[#E7ECEA]",
  DETAIL_TAKEAWAY:
    "mt-4 border-l-[3px] border-sem-blue-rule bg-sem-blue-bg px-4 py-3",
  DETAIL_TAKEAWAY_LABEL:
    "text-xs font-semibold uppercase tracking-wider text-sem-blue-text",
  DETAIL_TAKEAWAY_TEXT:
    "mt-1 text-sm leading-relaxed text-text-1",
  FALLBACK_LIST: "flex flex-col items-stretch",
  FALLBACK_CONNECTOR:
    "mx-auto flex h-7 flex-col items-center justify-center text-text-3",
  FALLBACK_LINE: "h-3 w-0.5 bg-line",
  FALLBACK_CARD:
    "rounded-lg border border-line bg-surface-1 p-4 transition-colors hover:border-text-2",
} as const;

export const DATA_FLOW_EDGE_COLORS = {
  STROKE_DEFAULT: "var(--text-3, #8A9692)",
  STROKE_HIGHLIGHTED: "var(--text-1, #E7ECEA)",
  STROKE_RETRY: "var(--sem-amber-rule, #FBBF24)",
  STROKE_ERROR: "var(--sem-red-rule, #F87171)",
  LABEL_BG_DEFAULT: "var(--surface-2, #1A2220)",
  LABEL_BG_HIGHLIGHTED: "var(--text-1, #E7ECEA)",
  LABEL_TEXT_DEFAULT: "var(--text-1, #E7ECEA)",
  LABEL_TEXT_HIGHLIGHTED: "var(--surface-page, #0B0F0E)",
} as const;
