export const DEMO_TOUR_STYLES = {
  PORTAL_ROOT: "fixed inset-0 z-[100] pointer-events-none",
  BACKDROP_FALLBACK:
    "fixed inset-0 bg-[#14201A]/35 pointer-events-auto dark:bg-black/45",
  SPOTLIGHT:
    "fixed rounded-lg border-2 border-primary pointer-events-none transition-all duration-200 shadow-[0_0_0_9999px_rgba(20,32,26,0.35)]",
  CLICK_CATCHER: "fixed inset-0 pointer-events-auto",
  CARD: "fixed z-[101] w-[calc(100vw-2rem)] max-w-[380px] rounded-lg border border-primary/40 bg-surface p-5 text-foreground shadow-md pointer-events-auto max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:left-auto max-sm:max-h-[40svh] max-sm:w-full max-sm:max-w-none max-sm:overflow-y-auto max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))]",
  CARD_CENTERED:
    "sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2",
  HEADER: "flex items-center justify-between gap-3",
  STEP_PILL:
    "inline-flex items-center rounded-md border border-line bg-background px-2.5 py-1 font-mono text-xs font-medium text-primary",
  TITLE: "mt-3 font-serif text-lg font-medium tracking-tight text-foreground",
  DESCRIPTION: "mt-1.5 text-sm leading-relaxed text-tertiary",
  FOOTER:
    "mt-5 flex items-center justify-between gap-2 border-t border-line pt-3.5",
  NAV_GROUP: "flex items-center gap-2",
} as const;
