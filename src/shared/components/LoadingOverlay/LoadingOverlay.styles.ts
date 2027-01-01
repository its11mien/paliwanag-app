export const LOADING_OVERLAY_STYLES = {
  BACKDROP:
    "fixed inset-0 z-[110] flex items-end justify-center bg-black/60 p-2 sm:items-center sm:p-4",
  CARD: "w-full max-w-[480px] rounded-xl border border-line bg-surface p-6 text-text-1 shadow-lg",
  HEADER: "flex items-baseline justify-between gap-3",
  TITLE: "font-serif text-[18px] font-medium tracking-tight text-text-1",
  TIMER: "shrink-0 font-mono text-[13px] tabular-nums text-text-3",
  SUBTITLE: "mt-1 truncate text-[13px] text-text-2",
  PROGRESS_TRACK: "mt-4 h-0.5 w-full overflow-hidden rounded-full bg-line",
  PROGRESS_FILL: "h-full bg-primary transition-[width] duration-300 ease-out",
  STEPS_LIST: "mt-4 space-y-2.5",
  STEP_ROW: "flex items-center justify-between gap-3 text-[13px]",
  STEP_LEFT: "flex min-w-0 items-center gap-2.5",
  STEP_COMPLETED: "text-text-2",
  STEP_ACTIVE: "font-medium text-text-1",
  STEP_UPCOMING: "text-text-3",
  STEP_DURATION: "shrink-0 font-mono text-[12px] tabular-nums text-text-3",
  HINT_TEXT: "mt-4 text-[13px] text-text-3",
  CALLOUT_AMBER:
    "mt-4 rounded-lg border border-sem-amber-border border-l-[3px] border-l-sem-amber-rule bg-sem-amber-bg p-3 text-[13px]",
  FOOTER: "mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4",
} as const;
