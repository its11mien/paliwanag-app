export const DATA_FLOW_DIAGRAM_STYLES = {
  WRAPPER: "space-y-4",
  CANVAS_SHELL:
    "relative min-h-[380px] h-[380px] w-full overflow-hidden rounded-lg border border-line bg-background lg:min-h-[480px] lg:h-[480px]",
  TOP_BAR:
    "pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2",
  HINT_PILL:
    "inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-tertiary",
  RESET_BUTTON:
    "pointer-events-auto inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
  HOVER_TOOLTIP:
    "pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/35 bg-surface px-3 py-2 text-xs",
  HOVER_TOOLTIP_SUMMARY: "text-foreground",
  HOVER_TOOLTIP_FILE:
    "shrink-0 rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-medium text-primary",
  NODE_BASE:
    "group relative flex w-[220px] items-center gap-2.5 rounded-lg border bg-surface px-3.5 py-3 text-left transition-colors duration-150 cursor-pointer",
  NODE_DEFAULT: "border-line hover:border-primary/60",
  NODE_HIGHLIGHTED: "border-primary ring-2 ring-primary/20",
  NODE_SELECTED: "border-primary bg-primary/[0.06] ring-2 ring-primary/25",
  NODE_ICON_WRAP:
    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary",
  NODE_TITLE: "truncate text-base font-semibold text-foreground",
  NODE_SUBTITLE: "truncate text-xs text-tertiary",
  HANDLE:
    "!h-2 !w-2 !border-2 !border-surface !bg-primary",
  DETAIL_PANEL:
    "rounded-lg border border-line bg-surface p-5 transition-colors",
  DETAIL_HEADER: "flex flex-wrap items-start justify-between gap-3",
  DETAIL_TITLE_ROW: "flex items-center gap-2.5",
  DETAIL_TITLE: "text-base font-semibold text-foreground",
  DETAIL_SUBTITLE: "text-xs text-tertiary",
  DETAIL_CLOSE_BTN:
    "inline-flex h-8 w-8 items-center justify-center rounded-md border border-line bg-background text-tertiary transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
  DETAIL_META_ROW: "mt-3 flex flex-wrap items-center gap-2",
  DETAIL_FILE_PILL:
    "inline-flex items-center gap-1.5 rounded-md border border-line bg-background px-2 py-0.5 font-mono text-xs font-medium text-primary",
  DETAIL_EXPLANATION:
    "mt-3 text-sm leading-relaxed text-foreground/90 sm:text-base",
  DETAIL_CODE_WRAP:
    "mt-4 overflow-hidden rounded-md border border-line bg-[#14201A] dark:bg-[#0B120F]",
  DETAIL_CODE_HEADER:
    "flex items-center justify-between border-b border-white/10 px-3 py-1.5 font-mono text-xs text-[#E8EEEA]/80",
  DETAIL_CODE_PRE:
    "overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-[#E8EEEA]",
  DETAIL_TAKEAWAY:
    "mt-4 border-l-2 border-highlight bg-highlight-soft/35 px-4 py-3",
  DETAIL_TAKEAWAY_LABEL:
    "text-xs font-semibold uppercase tracking-wider text-foreground",
  DETAIL_TAKEAWAY_TEXT:
    "mt-1 text-sm leading-relaxed text-foreground",
  FALLBACK_LIST: "flex flex-col items-stretch",
  FALLBACK_CONNECTOR:
    "mx-auto flex h-7 flex-col items-center justify-center text-primary/70",
  FALLBACK_LINE: "h-3 w-0.5 bg-line",
  FALLBACK_CARD:
    "rounded-lg border border-line bg-surface p-4 transition-colors hover:border-primary/40",
} as const;

export const DATA_FLOW_EDGE_COLORS = {
  STROKE_DEFAULT: "#1f5c45",
  STROKE_HIGHLIGHTED: "#f2c94c",
  LABEL_BG_DEFAULT: "#14201a",
  LABEL_BG_HIGHLIGHTED: "#1f5c45",
  LABEL_TEXT_DEFAULT: "#e8eeea",
  LABEL_TEXT_HIGHLIGHTED: "#ffffff",
} as const;
