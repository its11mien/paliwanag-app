export const DATA_FLOW_DIAGRAM_STYLES = {
  WRAPPER: "space-y-3",
  CANVAS_SHELL:
    "relative h-[240px] w-full overflow-hidden rounded-xl border border-black/10 bg-[#F4F8F6] sm:h-[260px] dark:border-white/10 dark:bg-[#081712]",
  TOP_BAR:
    "pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2",
  HINT_PILL:
    "inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-tertiary backdrop-blur-sm dark:border-white/10 dark:bg-[#0F2820]/90 dark:text-foreground/75",
  RESET_BUTTON:
    "pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-black/10 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-xs backdrop-blur-sm transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer dark:border-white/10 dark:bg-[#0F2820]/90 dark:text-foreground/90 dark:hover:border-[#5EE6B0]/50 dark:hover:text-[#5EE6B0]",
  HOVER_TOOLTIP:
    "pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-white/95 px-3 py-2 text-xs shadow-sm backdrop-blur-sm dark:border-[#5EE6B0]/30 dark:bg-[#0F2820]/95",
  HOVER_TOOLTIP_SUMMARY: "text-foreground/90 dark:text-foreground/90",
  HOVER_TOOLTIP_FILE:
    "shrink-0 rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-primary dark:bg-[#5EE6B0]/15 dark:text-[#5EE6B0]",
  NODE_BASE:
    "group relative flex w-[200px] items-center gap-2.5 rounded-xl border bg-white px-3.5 py-3 text-left shadow-xs transition-all duration-150 cursor-pointer dark:bg-[#0F2820]",
  NODE_DEFAULT:
    "border-black/12 hover:border-primary/60 hover:shadow-md dark:border-white/12 dark:hover:border-[#5EE6B0]/60",
  NODE_HIGHLIGHTED:
    "border-primary shadow-md ring-2 ring-primary/20 dark:border-[#5EE6B0] dark:ring-[#5EE6B0]/25",
  NODE_SELECTED:
    "border-primary bg-primary/[0.04] shadow-md ring-2 ring-primary/30 dark:border-[#5EE6B0] dark:bg-[#133328] dark:ring-[#5EE6B0]/35",
  NODE_ICON_WRAP:
    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15 dark:bg-[#5EE6B0]/12 dark:text-[#5EE6B0] dark:group-hover:bg-[#5EE6B0]/20",
  NODE_TITLE: "truncate text-xs font-semibold text-foreground sm:text-[13px]",
  NODE_SUBTITLE: "truncate text-[11px] text-tertiary dark:text-foreground/60",
  HANDLE:
    "!h-2 !w-2 !border-2 !border-white !bg-primary dark:!border-[#0F2820] dark:!bg-[#5EE6B0]",
  DETAIL_PANEL:
    "rounded-xl border border-primary/25 bg-[#F7F9F8] p-4 shadow-xs transition-colors sm:p-5 dark:border-[#5EE6B0]/25 dark:bg-[#0B1F18]",
  DETAIL_HEADER: "flex flex-wrap items-start justify-between gap-3",
  DETAIL_TITLE_ROW: "flex items-center gap-2.5",
  DETAIL_TITLE: "text-sm font-bold text-foreground sm:text-base",
  DETAIL_SUBTITLE: "text-xs text-tertiary dark:text-foreground/65",
  DETAIL_CLOSE_BTN:
    "inline-flex h-7 w-7 items-center justify-center rounded-lg border border-black/10 bg-white text-tertiary transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer dark:border-white/10 dark:bg-[#0F2820] dark:text-foreground/70 dark:hover:border-[#5EE6B0]/40 dark:hover:text-foreground",
  DETAIL_META_ROW: "mt-3 flex flex-wrap items-center gap-2",
  DETAIL_FILE_PILL:
    "inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary/8 px-2 py-0.5 font-mono text-[11px] font-medium text-primary dark:border-[#5EE6B0]/25 dark:bg-[#5EE6B0]/10 dark:text-[#5EE6B0]",
  DETAIL_EXPLANATION:
    "mt-3 text-xs leading-relaxed text-foreground/85 sm:text-sm dark:text-foreground/80",
  DETAIL_CODE_WRAP:
    "mt-3.5 overflow-hidden rounded-lg border border-black/10 bg-[#0B1F18] dark:border-white/10 dark:bg-[#06120E]",
  DETAIL_CODE_HEADER:
    "flex items-center justify-between border-b border-white/10 px-3 py-1.5 font-mono text-[11px] text-[#5EE6B0]/85",
  DETAIL_CODE_PRE:
    "overflow-x-auto p-3 font-mono text-xs leading-relaxed text-[#E6F4EA]",
  DETAIL_TAKEAWAY:
    "mt-3.5 rounded-lg border border-primary/20 bg-primary/[0.06] p-3.5 dark:border-[#5EE6B0]/25 dark:bg-[#5EE6B0]/[0.08]",
  DETAIL_TAKEAWAY_LABEL:
    "text-[11px] font-bold uppercase tracking-wider text-primary dark:text-[#5EE6B0]",
  DETAIL_TAKEAWAY_TEXT:
    "mt-1 text-xs leading-relaxed text-foreground/90 sm:text-sm dark:text-foreground/85",
  FALLBACK_LIST: "flex flex-col items-stretch",
  FALLBACK_CONNECTOR:
    "mx-auto flex h-7 flex-col items-center justify-center text-primary/70 dark:text-[#5EE6B0]/70",
  FALLBACK_LINE: "h-3 w-0.5 bg-primary/35 dark:bg-[#5EE6B0]/35",
  FALLBACK_CARD:
    "rounded-xl border border-black/10 bg-[#F7F9F8] p-4 transition-colors hover:border-primary/40 dark:border-white/10 dark:bg-secondary/50 dark:hover:border-[#5EE6B0]/40",
} as const;

export const DATA_FLOW_EDGE_COLORS = {
  STROKE_DEFAULT: "#0f6b4f",
  STROKE_HIGHLIGHTED: "#5ee6b0",
  LABEL_BG_DEFAULT: "#0f2820",
  LABEL_BG_HIGHLIGHTED: "#0f6b4f",
  LABEL_TEXT_DEFAULT: "#d9f3e7",
  LABEL_TEXT_HIGHLIGHTED: "#ffffff",
} as const;
