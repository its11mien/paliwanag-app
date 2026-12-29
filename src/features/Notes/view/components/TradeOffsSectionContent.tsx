import type { IconType } from "react-icons";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import {
  buildTradeOffBreakdown,
  getEvidenceBadgeMeta,
} from "@/features/Notes/model/utils/notesView.utils";
import type { SelectedEvidenceItem } from "@/features/Notes/view/components/EvidencePanel";
import type { NoteItem } from "@/lib/types/notes.types";
import { Badge } from "@/shared/components/Badge/Badge";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";

export interface TradeOffsSectionContentProps {
  items: readonly NoteItem[];
  sectionSummary: string;
  whatLabel: string;
  howLabel: string;
  whyLabel: string;
  CodeIcon: IconType;
  onSelectEvidence?: (item: SelectedEvidenceItem) => void;
}

export function TradeOffsSectionContent({
  items,
  sectionSummary,
  whatLabel,
  howLabel,
  whyLabel,
  CodeIcon,
  onSelectEvidence,
}: TradeOffsSectionContentProps) {
  return (
    <div className="divide-y divide-line">
      {items.map((item) => {
        const badge = getEvidenceBadgeMeta(item.tag);
        const breakdown = buildTradeOffBreakdown(item, sectionSummary);
        const fileRef = item.evidence?.fileRef ?? item.fileRef;

        return (
          <article key={item.title} className="space-y-3 py-5 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">
                {item.title}
              </h3>
              <Badge tone={badge.tone} size="sm" withDot>
                {badge.label}
              </Badge>
            </div>

            <dl className="space-y-2.5 text-sm leading-relaxed sm:text-base">
              <div>
                <dt className="inline font-semibold text-foreground">
                  {whatLabel}:{" "}
                </dt>
                <dd className="inline text-foreground/90">
                  <InlineCodeText text={breakdown.what} />
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold text-foreground">
                  {howLabel}:{" "}
                </dt>
                <dd className="inline text-tertiary">
                  <InlineCodeText text={breakdown.how} />
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold text-foreground">
                  {whyLabel}:{" "}
                </dt>
                <dd className="inline text-tertiary">
                  <InlineCodeText text={breakdown.why} />
                </dd>
              </div>
              {item.whatWouldChangeNext && (
                <div>
                  <dt className="inline font-semibold text-foreground">
                    {NOTES_CONSTANTS.TRADE_OFFS_LABELS.CHANGE_NEXT_PREFIX}
                  </dt>
                  <dd className="inline text-tertiary">
                    <InlineCodeText text={item.whatWouldChangeNext} />
                  </dd>
                </div>
              )}
            </dl>

            {fileRef && (
              <button
                type="button"
                onClick={() =>
                  onSelectEvidence?.({
                    title: item.title,
                    tag: item.tag,
                    fileRef,
                    lineStart: item.evidence?.lineStart,
                    lineEnd: item.evidence?.lineEnd,
                    snippet: item.evidence?.snippet,
                    summary: item.detail,
                  })
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 font-mono text-xs text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                <CodeIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>{fileRef}</span>
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}
