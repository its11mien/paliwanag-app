import type { ConfidenceTag } from "@/lib/types/notes.types";

export const SEMANTIC_MARKER_STYLES = {
  BASE: "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium leading-tight",
  KIND: {
    found_in_code:
      "border-sem-emerald-border bg-sem-emerald-bg text-sem-emerald-text",
    inferred: "border-sem-amber-border bg-sem-amber-bg text-sem-amber-text",
  } as Record<ConfidenceTag, string>,
  ICON: {
    found_in_code: "h-3.5 w-3.5 shrink-0 text-sem-emerald-rule",
    inferred: "h-3.5 w-3.5 shrink-0 text-sem-amber-rule",
  } as Record<ConfidenceTag, string>,
} as const;
