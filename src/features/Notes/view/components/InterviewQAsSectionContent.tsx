"use client";

import { useId, useState } from "react";
import type { IconType } from "react-icons";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import { getEvidenceBadgeMeta } from "@/features/Notes/model/utils/notesView.utils";
import type { SelectedEvidenceItem } from "@/features/Notes/view/components/EvidencePanel";
import type { InterviewQA } from "@/lib/types/notes.types";
import { Badge } from "@/shared/components/Badge/Badge";
import { Button } from "@/shared/components/Button/Button";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";
import { cn } from "@/shared/utils/cn.utils";

const EMPTY_NUMBER_SET: ReadonlySet<number> = new Set<number>();

export interface InterviewQAsSectionContentProps {
  qas: readonly InterviewQA[];
  practiceMode: boolean;
  filterMissedOnly?: boolean;
  revealedQAs: ReadonlySet<number>;
  masteredQAs: ReadonlySet<number>;
  reviewAgainQAs?: ReadonlySet<number>;
  masteredCount: number;
  practicePercent: number;
  practiceProgressLabel: string;
  gotItSuffix: string;
  revealLabel: string;
  hideLabel: string;
  markMasteredLabel: string;
  masteredLabel: string;
  progressAriaLabel: string;
  CheckIcon: IconType;
  ChevronDownIcon: IconType;
  ChevronUpIcon: IconType;
  CodeIcon: IconType;
  onToggleRevealQA: (index: number) => void;
  onToggleMasteredQA: (index: number) => void;
  onToggleReviewAgainQA?: (index: number) => void;
  onToggleFilterMissedOnly?: () => void;
  onSelectEvidence?: (item: SelectedEvidenceItem) => void;
}

export function InterviewQAsSectionContent({
  qas,
  practiceMode,
  filterMissedOnly = false,
  revealedQAs,
  masteredQAs,
  reviewAgainQAs = EMPTY_NUMBER_SET,
  masteredCount,
  practicePercent,
  practiceProgressLabel,
  gotItSuffix,
  revealLabel,
  hideLabel,
  markMasteredLabel,
  masteredLabel,
  progressAriaLabel,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CodeIcon,
  onToggleRevealQA,
  onToggleMasteredQA,
  onToggleReviewAgainQA,
  onToggleFilterMissedOnly,
  onSelectEvidence,
}: InterviewQAsSectionContentProps) {
  const baseId = useId();
  const [mobileCardIndex, setMobileCardIndex] = useState(0);

  const visibleEntries = qas
    .map((qa, index) => ({ qa, index }))
    .filter(({ index }) =>
      filterMissedOnly ? reviewAgainQAs.has(index) || !masteredQAs.has(index) : true,
    );

  const safeMobileIndex =
    visibleEntries.length > 0
      ? Math.min(mobileCardIndex, visibleEntries.length - 1)
      : 0;
  const activeMobileEntry = visibleEntries[safeMobileIndex];

  return (
    <div className="space-y-5">
      {practiceMode && (
        <div className="space-y-3 rounded-lg border border-line bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-foreground">
              {practiceProgressLabel}
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-primary">
                {masteredCount} / {qas.length} {gotItSuffix}
              </span>
              {onToggleFilterMissedOnly && (
                <Button
                  variant={filterMissedOnly ? "primary" : "outline"}
                  size="xs"
                  aria-pressed={filterMissedOnly}
                  onClick={onToggleFilterMissedOnly}
                >
                  {NOTES_CONSTANTS.QA.FILTER_MISSED_LABEL}
                </Button>
              )}
            </div>
          </div>

          <div
            role="progressbar"
            aria-label={progressAriaLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={practicePercent}
            className="h-2 w-full overflow-hidden rounded-full bg-line"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${practicePercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Mobile one-question-at-a-time flashcard in Practice mode */}
      {practiceMode && activeMobileEntry && (
        <div className="space-y-4 rounded-lg border border-line bg-background p-4 sm:hidden">
          <div className="flex items-center justify-between gap-2 text-xs text-tertiary">
            <span className="font-mono font-semibold text-foreground">
              {NOTES_CONSTANTS.QA.formatQuestionCounter(
                safeMobileIndex + 1,
                visibleEntries.length,
              )}
            </span>
            {activeMobileEntry.qa.difficulty && (
              <span className="font-mono">{activeMobileEntry.qa.difficulty}</span>
            )}
          </div>

          <p className="font-serif text-xl leading-snug text-foreground">
            <InlineCodeText text={activeMobileEntry.qa.question} />
          </p>

          <Button
            variant="outline"
            size="md"
            fullWidth
            aria-expanded={revealedQAs.has(activeMobileEntry.index)}
            onClick={() => onToggleRevealQA(activeMobileEntry.index)}
          >
            {revealedQAs.has(activeMobileEntry.index) ? hideLabel : revealLabel}
          </Button>

          {revealedQAs.has(activeMobileEntry.index) && (
            <div className="space-y-3 border-t border-line pt-3 text-sm leading-relaxed">
              {activeMobileEntry.qa.shortAnswer30s && (
                <div className="border-l-2 border-highlight bg-highlight-soft/35 px-3 py-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    {NOTES_CONSTANTS.QA.SAY_IN_30S_LABEL}
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    <InlineCodeText text={activeMobileEntry.qa.shortAnswer30s} />
                  </p>
                </div>
              )}
              <p className="text-foreground/90">
                <InlineCodeText text={activeMobileEntry.qa.answer} />
              </p>
              {activeMobileEntry.qa.followUp && (
                <p className="text-sm text-tertiary">
                  <span className="font-semibold text-foreground">
                    {NOTES_CONSTANTS.QA.FOLLOW_UP_PREFIX}
                  </span>
                  <InlineCodeText text={activeMobileEntry.qa.followUp} />
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {onToggleReviewAgainQA && (
              <Button
                variant="outline"
                size="md"
                aria-pressed={reviewAgainQAs.has(activeMobileEntry.index)}
                onClick={() => onToggleReviewAgainQA(activeMobileEntry.index)}
                className={cn(
                  "min-h-[44px]",
                  reviewAgainQAs.has(activeMobileEntry.index) &&
                    "border-warning bg-warning-soft text-warning",
                )}
              >
                {NOTES_CONSTANTS.QA.REVIEW_AGAIN_LABEL}
              </Button>
            )}
            <Button
              variant="outline"
              size="md"
              aria-pressed={masteredQAs.has(activeMobileEntry.index)}
              leftIcon={<CheckIcon className="h-4 w-4" />}
              onClick={() => onToggleMasteredQA(activeMobileEntry.index)}
              className={cn(
                "min-h-[44px]",
                masteredQAs.has(activeMobileEntry.index) &&
                  "border-primary bg-primary/10 text-primary",
              )}
            >
              {masteredQAs.has(activeMobileEntry.index)
                ? masteredLabel
                : markMasteredLabel}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
            <Button
              variant="ghost"
              size="sm"
              disabled={safeMobileIndex === 0}
              onClick={() =>
                setMobileCardIndex((prev) => Math.max(0, prev - 1))
              }
            >
              {NOTES_CONSTANTS.QA.PREVIOUS_LABEL}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={safeMobileIndex >= visibleEntries.length - 1}
              onClick={() =>
                setMobileCardIndex((prev) =>
                  Math.min(visibleEntries.length - 1, prev + 1),
                )
              }
            >
              {NOTES_CONSTANTS.QA.NEXT_LABEL}
            </Button>
          </div>
        </div>
      )}

      <ol className={cn("divide-y divide-line", practiceMode && "hidden sm:block")}>
        {visibleEntries.map(({ qa, index }) => {
          const isRevealed = revealedQAs.has(index);
          const isMastered = masteredQAs.has(index);
          const isReviewAgain = reviewAgainQAs.has(index);
          const answerId = `${baseId}-qa-${index}`;
          const badge = getEvidenceBadgeMeta(qa.tag);
          const fileRef = qa.evidence?.fileRef ?? qa.fileRef;

          return (
            <li key={qa.id} className="py-4 first:pt-0 last:pb-0">
              <button
                type="button"
                aria-expanded={isRevealed}
                aria-controls={answerId}
                aria-label={`${qa.question} — ${isRevealed ? hideLabel : revealLabel}`}
                onClick={() => onToggleRevealQA(index)}
                className="flex min-h-[48px] w-full items-start justify-between gap-3 text-left transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold",
                      isMastered
                        ? "border-primary bg-primary text-primary-foreground"
                        : isReviewAgain
                          ? "border-warning bg-warning-soft text-warning"
                          : "border-line bg-background text-tertiary",
                    )}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="block text-base font-semibold leading-snug text-foreground [overflow-wrap:anywhere]">
                      <InlineCodeText text={qa.question} />
                    </span>
                    {qa.difficulty && (
                      <span className="inline-block font-mono text-xs text-tertiary">
                        {qa.difficulty}
                      </span>
                    )}
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-primary"
                >
                  {isRevealed ? (
                    <ChevronUpIcon className="h-4 w-4" />
                  ) : (
                    <ChevronDownIcon className="h-4 w-4" />
                  )}
                </span>
              </button>

              {isRevealed && (
                <div
                  id={answerId}
                  className="mt-3 space-y-3.5 pl-9 text-sm leading-relaxed sm:text-base"
                >
                  {qa.shortAnswer30s && (
                    <div className="border-l-2 border-highlight bg-highlight-soft/35 px-3.5 py-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                        {NOTES_CONSTANTS.QA.SAY_IN_30S_LABEL}
                      </p>
                      <p className="mt-1 text-sm text-foreground">
                        <InlineCodeText text={qa.shortAnswer30s} />
                      </p>
                    </div>
                  )}

                  <p className="text-foreground/90">
                    <InlineCodeText text={qa.answer} />
                  </p>

                  {qa.followUp && (
                    <p className="text-sm text-tertiary">
                      <span className="font-semibold text-foreground">
                        {NOTES_CONSTANTS.QA.FOLLOW_UP_PREFIX}
                      </span>
                      <InlineCodeText text={qa.followUp} />
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge tone={badge.tone} size="sm" withDot>
                        {badge.label}
                      </Badge>
                      {fileRef && (
                        <button
                          type="button"
                          onClick={() =>
                            onSelectEvidence?.({
                              title: qa.question,
                              tag: qa.tag,
                              fileRef,
                              lineStart: qa.evidence?.lineStart,
                              lineEnd: qa.evidence?.lineEnd,
                              snippet: qa.evidence?.snippet,
                              summary: qa.answer,
                            })
                          }
                          className="inline-flex items-center gap-1 font-mono text-xs text-primary underline-offset-4 hover:underline cursor-pointer"
                        >
                          <CodeIcon aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>{fileRef}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {onToggleReviewAgainQA && (
                        <Button
                          variant="outline"
                          size="sm"
                          aria-pressed={isReviewAgain}
                          onClick={() => onToggleReviewAgainQA(index)}
                          className={cn(
                            isReviewAgain &&
                              "border-warning bg-warning-soft text-warning",
                          )}
                        >
                          {NOTES_CONSTANTS.QA.REVIEW_AGAIN_LABEL}
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        aria-pressed={isMastered}
                        leftIcon={<CheckIcon className="h-3.5 w-3.5" />}
                        onClick={() => onToggleMasteredQA(index)}
                        className={cn(
                          isMastered &&
                            "border-primary bg-primary/10 text-primary",
                        )}
                      >
                        {isMastered ? masteredLabel : markMasteredLabel}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
