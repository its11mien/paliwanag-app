export const DEMO_TOUR_STYLES = {
  PORTAL_ROOT: "fixed inset-0 z-[100] pointer-events-none",
  BACKDROP_FALLBACK:
    "fixed inset-0 bg-[#06120E]/70 backdrop-blur-[2px] pointer-events-auto",
  SPOTLIGHT:
    "fixed rounded-xl border-2 border-[#5EE6B0] pointer-events-none transition-all duration-200 shadow-[0_0_0_9999px_rgba(6,18,14,0.72)]",
  CLICK_CATCHER: "fixed inset-0 pointer-events-auto",
  CARD: "fixed z-[101] w-[calc(100vw-2rem)] max-w-[380px] rounded-2xl border border-[#5EE6B0]/30 bg-[#0F2820] p-5 text-[#F4F7F5] shadow-2xl pointer-events-auto",
  CARD_CENTERED: "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
  HEADER: "flex items-center justify-between gap-3",
  STEP_PILL:
    "inline-flex items-center rounded-full border border-[#5EE6B0]/30 bg-[#5EE6B0]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#5EE6B0]",
  CLOSE_BTN:
    "inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#F4F7F5]/70 transition-colors hover:border-[#5EE6B0]/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EE6B0] cursor-pointer",
  TITLE: "mt-3 text-base font-bold tracking-tight text-white",
  DESCRIPTION: "mt-1.5 text-xs leading-relaxed text-[#D9F3E7]/85 sm:text-sm",
  FOOTER:
    "mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5",
  SKIP_BTN:
    "rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#D9F3E7]/70 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EE6B0] cursor-pointer",
  NAV_GROUP: "flex items-center gap-2",
  BACK_BTN:
    "rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#F4F7F5] transition-colors hover:border-[#5EE6B0]/40 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EE6B0] cursor-pointer",
  NEXT_BTN:
    "rounded-lg bg-[#5EE6B0] px-3.5 py-1.5 text-xs font-semibold text-[#0B1F18] transition-colors hover:bg-[#76EDBE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer",
} as const;
