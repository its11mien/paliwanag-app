import type { IconType } from "react-icons";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import {
  buildTradeOffBreakdown,
  getEvidenceBadgeMeta,
} from "@/features/Notes/model/utils/notesView.utils";
import type { SelectedEvidenceItem } from "@/features/Notes/view/components/EvidencePanel";
import type { NoteItem } from "@/lib/types/notes.types";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";
import { SemanticCallout } from "@/shared/components/SemanticCallout/SemanticCallout";
import { SemanticMarker } from "@/shared/components/SemanticMarker/SemanticMarker";

export interface TradeOffsSectionContentProps {
  items: readonly NoteItem[];
  sectionSummary: string;
  whatLabel: string;
  howLabel: string;
  whyLabel: string;
  CodeIcon: IconType;
  CheckIcon?: IconType;
  AlertIcon?: IconType;
  ArrowRightIcon?: IconType;
  onSelectEvidence?: (item: SelectedEvidenceItem) => void;
}

export function TradeOffsSectionContent({
  items,
  sectionSummary,
  whatLabel,
  howLabel,
  whyLabel,
  CodeIcon,
  CheckIcon = NOTES_CONSTANTS.ICONS.CHECK,
  AlertIcon = NOTES_CONSTANTS.ICONS.ALERT,
  ArrowRightIcon = NOTES_CONSTANTS.ICONS.ARROW_RIGHT,
  onSelectEvidence,
}: TradeOffsSectionContentProps) {
  return (
    <div className="divide-y divide-line">
      {items.map((item) => {
        const badge = getEvidenceBadgeMeta(item.tag);
        const breakdown = buildTradeOffBreakdown(item, sectionSummary);
        const fileRef = item.evidence?.fileRef ?? item.fileRef;
        const MarkerIcon =
          item.tag === "found_in_code" ? CheckIcon : AlertIcon;

        return (
          <article key={item.title} className="space-y-3.5 py-5 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-base font-semibold text-text-1">
                <InlineCodeText text={item.title} />
              </h3>
              <SemanticMarker
                kind={item.tag}
                label={badge.label}
                Icon={MarkerIcon}
              />
            </div>

            <dl className="space-y-2.5 text-sm leading-relaxed sm:text-base">
              <div>
                <dt className="inline font-semibold text-text-1">
                  {whatLabel}:{" "}
                </dt>
                <dd className="inline text-text-2">
                  <InlineCodeText text={breakdown.what} />
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold text-text-1">
                  {howLabel}:{" "}
                </dt>
                <dd className="inline text-text-2">
                  <InlineCodeText text={breakdown.how} />
                </dd>
              </div>
            </dl>

            <SemanticCallout tone="caution" label={whyLabel} Icon={AlertIcon}>
              <InlineCodeText text={breakdown.why} />
            </SemanticCallout>

            {item.whatWouldChangeNext && (
              <div className="flex items-start gap-2 text-sm leading-relaxed text-text-2">
                <ArrowRightIcon
                  aria-hidden="true"
                  className="mt-1 h-4 w-4 shrink-0 text-text-3"
                />
                <p>
                  <span className="font-semibold text-text-1">
                    {NOTES_CONSTANTS.TRADE_OFFS_LABELS.CHANGE_NEXT_PREFIX}
                  </span>
                  <InlineCodeText text={item.whatWouldChangeNext} />
                </p>
              </div>
            )}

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
                className="inline-flex min-h-[36px] items-center gap-1.5 font-mono text-xs text-text-2 underline-offset-4 hover:text-text-1 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-2 cursor-pointer"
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
