export type SemanticCalloutTone = "context" | "say" | "caution" | "error";

export const SEMANTIC_CALLOUT_STYLES = {
  BASE: "rounded-md border-l-[3px] px-4 py-3 text-text-1",
  UNTINTED: "bg-surface-1 border-y border-r border-line",
  TINTED: {
    context: "bg-sem-blue-bg border-y border-r border-sem-blue-border",
    say: "bg-sem-emerald-bg border-y border-r border-sem-emerald-border",
    caution: "bg-sem-amber-bg border-y border-r border-sem-amber-border",
    error: "bg-sem-red-bg border-y border-r border-sem-red-border",
  } as Record<SemanticCalloutTone, string>,
  RULE: {
    context: "border-l-sem-blue-rule",
    say: "border-l-sem-emerald-rule",
    caution: "border-l-sem-amber-rule",
    error: "border-l-sem-red-rule",
  } as Record<SemanticCalloutTone, string>,
  HEADER: "flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider",
  LABEL: {
    context: "text-sem-blue-text",
    say: "text-sem-emerald-text",
    caution: "text-sem-amber-text",
    error: "text-sem-red-text",
  } as Record<SemanticCalloutTone, string>,
  ICON: {
    context: "h-3.5 w-3.5 shrink-0 text-sem-blue-rule",
    say: "h-3.5 w-3.5 shrink-0 text-sem-emerald-rule",
    caution: "h-3.5 w-3.5 shrink-0 text-sem-amber-rule",
    error: "h-3.5 w-3.5 shrink-0 text-sem-red-rule",
  } as Record<SemanticCalloutTone, string>,
  BODY: "mt-1.5 text-sm leading-relaxed text-text-1",
} as const;
