export const LOADING_OVERLAY_STYLES = {
  BACKDROP:
    "fixed inset-0 z-[110] flex items-center justify-center bg-[#06120E]/75 p-4 backdrop-blur-xs",
  CARD: "w-full max-w-md rounded-2xl border border-[#5EE6B0]/25 bg-[#0F2820] p-6 text-[#F4F7F5] shadow-2xl",
  HEADER: "flex items-center gap-3.5",
  SPINNER_WRAP:
    "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5EE6B0]/12 text-[#5EE6B0]",
  TITLE: "text-base font-bold tracking-tight text-white",
  SUBTITLE: "mt-0.5 text-xs text-[#D9F3E7]/70",
  STEPS_LIST: "mt-5 space-y-2.5 border-t border-white/10 pt-4",
  STEP_ROW: "flex items-center gap-2.5 text-xs sm:text-sm transition-colors",
  STEP_COMPLETED: "text-[#5EE6B0]",
  STEP_ACTIVE: "font-semibold text-white",
  STEP_UPCOMING: "text-[#D9F3E7]/45",
  STEP_ICON_COMPLETED:
    "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5EE6B0]/20 text-[#5EE6B0]",
  STEP_ICON_ACTIVE:
    "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#5EE6B0] bg-[#5EE6B0]/15",
  STEP_ICON_UPCOMING:
    "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/20",
  STEP_DOT_ACTIVE: "h-2 w-2 rounded-full bg-[#5EE6B0] animate-pulse",
  STEP_DOT_UPCOMING: "h-1.5 w-1.5 rounded-full bg-white/30",
} as const;
