import type { IconType } from "react-icons";
import {
  buildTradeOffBreakdown,
  getEvidenceBadgeMeta,
} from "@/features/Notes/model/utils/notesView.utils";
import type { NoteItem } from "@/lib/types/notes.types";
import { Badge } from "@/shared/components/Badge/Badge";

export interface TradeOffsSectionContentProps {
  items: readonly NoteItem[];
  sectionSummary: string;
  whatLabel: string;
  howLabel: string;
  whyLabel: string;
  CodeIcon: IconType;
}

export function TradeOffsSectionContent({
  items,
  sectionSummary,
  whatLabel,
  howLabel,
  whyLabel,
  CodeIcon,
}: TradeOffsSectionContentProps) {
  return (
    <div className="space-y-4">
      {items.map((item) => {
        const badge = getEvidenceBadgeMeta(item.tag);
        const breakdown = buildTradeOffBreakdown(item, sectionSummary);

        return (
          <article
            key={item.title}
            className="rounded-xl border border-black/10 bg-[#F7F9F8] p-4 sm:p-5 dark:border-white/10 dark:bg-secondary/50"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-foreground sm:text-base">
                {item.title}
              </h3>
              <Badge tone={badge.tone} size="sm" withDot>
                {badge.label}
              </Badge>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-lg border border-black/5 bg-white p-3 dark:border-white/10 dark:bg-[#0F2820]">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {whatLabel}
                </span>
                <p className="mt-1 text-xs leading-relaxed text-foreground">
                  {breakdown.what}
                </p>
              </div>

              <div className="rounded-lg border border-black/5 bg-white p-3 dark:border-white/10 dark:bg-[#0F2820]">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {howLabel}
                </span>
                <p className="mt-1 text-xs leading-relaxed text-tertiary dark:text-foreground/75">
                  {breakdown.how}
                </p>
              </div>

              <div className="rounded-lg border border-black/5 bg-white p-3 dark:border-white/10 dark:bg-[#0F2820]">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {whyLabel}
                </span>
                <p className="mt-1 text-xs leading-relaxed text-tertiary dark:text-foreground/75">
                  {breakdown.why}
                </p>
              </div>
            </div>

            {item.fileRef && (
              <div className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs text-primary">
                <CodeIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>{item.fileRef}</span>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
