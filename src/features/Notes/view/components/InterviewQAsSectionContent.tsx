"use client";

import { useId, useState } from "react";
import type { IconType } from "react-icons";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import { getEvidenceBadgeMeta } from "@/features/Notes/model/utils/notesView.utils";
import type { SelectedEvidenceItem } from "@/features/Notes/view/components/EvidencePanel";
import type { InterviewQA } from "@/lib/types/notes.types";
import { Button } from "@/shared/components/Button/Button";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";
import { SemanticCallout } from "@/shared/components/SemanticCallout/SemanticCallout";
import { SemanticMarker } from "@/shared/components/SemanticMarker/SemanticMarker";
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
  AlertIcon?: IconType;
  HelpIcon?: IconType;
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
  AlertIcon = NOTES_CONSTANTS.ICONS.ALERT,
  HelpIcon = NOTES_CONSTANTS.ICONS.HELP,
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
  const [expandedDeepQAs, setExpandedDeepQAs] = useState<Set<number>>(
    () => new Set(),
  );

  const toggleDeepAnswer = (index: number) => {
    setExpandedDeepQAs((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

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
        <div className="space-y-3 rounded-lg border border-line bg-surface-1 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-text-1">
              {practiceProgressLabel}
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-text-2">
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
              className="h-full rounded-full bg-sem-emerald-rule transition-all duration-300"
              style={{ width: `${practicePercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Mobile one-question-at-a-time flashcard in Practice mode */}
      {practiceMode && activeMobileEntry && (
        <div className="space-y-4 rounded-lg border border-line bg-surface-1 p-4 sm:hidden">
          <div className="flex items-center justify-between gap-2 text-xs text-text-3">
            <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-text-1">
              <span className="inline-flex h-5 items-center rounded border border-sem-blue-border bg-sem-blue-bg px-1.5 font-mono text-[11px] font-semibold text-sem-blue-text">
                Q{activeMobileEntry.index + 1}
              </span>
              <span>
                {NOTES_CONSTANTS.QA.formatQuestionCounter(
                  safeMobileIndex + 1,
                  visibleEntries.length,
                )}
              </span>
            </span>
            {activeMobileEntry.qa.difficulty && (
              <span className="font-mono text-text-3">
                {activeMobileEntry.qa.difficulty}
              </span>
            )}
          </div>

          <p className="font-serif text-xl leading-snug text-text-1">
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
                <SemanticCallout
                  tone="say"
                  label={NOTES_CONSTANTS.QA.SAY_IN_30S_LABEL}
                  Icon={CheckIcon}
                >
                  <InlineCodeText text={activeMobileEntry.qa.shortAnswer30s} />
                </SemanticCallout>
              )}
              <p className="text-text-2">
                <InlineCodeText text={activeMobileEntry.qa.answer} />
              </p>
              {activeMobileEntry.qa.followUp && (
                <SemanticCallout
                  tone="context"
                  label={NOTES_CONSTANTS.QA.FOLLOW_UP_PREFIX}
                  Icon={HelpIcon}
                >
                  <InlineCodeText text={activeMobileEntry.qa.followUp} />
                </SemanticCallout>
              )}
              {activeMobileEntry.qa.pitfall && (
                <SemanticCallout
                  tone="caution"
                  label={NOTES_CONSTANTS.QA.PITFALL_LABEL}
                  Icon={AlertIcon}
                >
                  <InlineCodeText text={activeMobileEntry.qa.pitfall} />
                </SemanticCallout>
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
                    "border-text-2 bg-surface-2 text-text-1",
                )}
              >
                {NOTES_CONSTANTS.QA.REVIEW_AGAIN_LABEL}
              </Button>
            )}
            <Button
              variant="outline"
              size="md"
              aria-pressed={masteredQAs.has(activeMobileEntry.index)}
              leftIcon={
                masteredQAs.has(activeMobileEntry.index) ? (
                  <CheckIcon className="h-4 w-4" />
                ) : undefined
              }
              onClick={() => onToggleMasteredQA(activeMobileEntry.index)}
              className={cn(
                "min-h-[44px]",
                masteredQAs.has(activeMobileEntry.index)
                  ? "border-sem-emerald-border bg-sem-emerald-bg font-semibold text-sem-emerald-text hover:bg-sem-emerald-bg"
                  : "border-line text-text-2 hover:border-text-2 hover:text-text-1",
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
          const isDeepExpanded =
            !qa.shortAnswer30s || expandedDeepQAs.has(index);
          const answerId = `${baseId}-qa-${index}`;
          const badge = getEvidenceBadgeMeta(qa.tag);
          const fileRef = qa.evidence?.fileRef ?? qa.fileRef;
          const MarkerIcon =
            qa.tag === "found_in_code" ? CheckIcon : AlertIcon;

          return (
            <li key={qa.id} className="py-4 first:pt-0 last:pb-0">
              <button
                type="button"
                aria-expanded={isRevealed}
                aria-controls={answerId}
                aria-label={`${qa.question} — ${isRevealed ? hideLabel : revealLabel}`}
                onClick={() => onToggleRevealQA(index)}
                className="flex min-h-[48px] w-full items-start justify-between gap-3 text-left transition-colors hover:text-text-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-2 cursor-pointer"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-6 min-w-[28px] shrink-0 items-center justify-center rounded-md border px-1.5 font-mono text-xs font-semibold",
                      isMastered
                        ? "border-sem-emerald-border bg-sem-emerald-bg text-sem-emerald-text"
                        : "border-sem-blue-border bg-sem-blue-bg text-sem-blue-text",
                    )}
                  >
                    Q{index + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="block text-base font-semibold leading-snug text-text-1 [overflow-wrap:anywhere]">
                      <InlineCodeText text={qa.question} />
                    </span>
                    {qa.difficulty && (
                      <span className="inline-block font-mono text-xs text-text-3">
                        {qa.difficulty}
                      </span>
                    )}
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-text-2"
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
                  className="mt-3 space-y-3.5 pl-10 text-sm leading-relaxed sm:text-base"
                >
                  {qa.shortAnswer30s && (
                    <SemanticCallout
                      tone="say"
                      label={NOTES_CONSTANTS.QA.SAY_IN_30S_LABEL}
                      Icon={CheckIcon}
                    >
                      <InlineCodeText text={qa.shortAnswer30s} />
                    </SemanticCallout>
                  )}

                  {qa.shortAnswer30s && (
                    <div>
                      <Button
                        variant="ghost"
                        size="xs"
                        aria-expanded={isDeepExpanded}
                        onClick={() => toggleDeepAnswer(index)}
                        rightIcon={
                          isDeepExpanded ? (
                            <ChevronUpIcon className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDownIcon className="h-3.5 w-3.5" />
                          )
                        }
                      >
                        {isDeepExpanded
                          ? NOTES_CONSTANTS.QA.HIDE_DEEPER_LABEL
                          : NOTES_CONSTANTS.QA.GO_DEEPER_LABEL}
                      </Button>
                    </div>
                  )}

                  {isDeepExpanded && (
                    <p className="text-text-2">
                      <InlineCodeText text={qa.answer} />
                    </p>
                  )}

                  {qa.followUp && (
                    <SemanticCallout
                      tone="context"
                      label={NOTES_CONSTANTS.QA.FOLLOW_UP_PREFIX}
                      Icon={HelpIcon}
                    >
                      <InlineCodeText text={qa.followUp} />
                    </SemanticCallout>
                  )}

                  {qa.pitfall && (
                    <SemanticCallout
                      tone="caution"
                      label={NOTES_CONSTANTS.QA.PITFALL_LABEL}
                      Icon={AlertIcon}
                    >
                      <InlineCodeText text={qa.pitfall} />
                    </SemanticCallout>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <SemanticMarker
                        kind={qa.tag}
                        label={badge.label}
                        Icon={MarkerIcon}
                      />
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
                          className="inline-flex items-center gap-1 font-mono text-xs text-text-2 underline-offset-4 hover:text-text-1 hover:underline cursor-pointer"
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
                              "border-text-2 bg-surface-2 text-text-1",
                          )}
                        >
                          {NOTES_CONSTANTS.QA.REVIEW_AGAIN_LABEL}
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        aria-pressed={isMastered}
                        leftIcon={
                          isMastered ? (
                            <CheckIcon className="h-3.5 w-3.5" />
                          ) : undefined
                        }
                        onClick={() => onToggleMasteredQA(index)}
                        className={cn(
                          isMastered
                            ? "border-sem-emerald-border bg-sem-emerald-bg font-semibold text-sem-emerald-text hover:bg-sem-emerald-bg"
                            : "border-line text-text-2 hover:border-text-2 hover:text-text-1",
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
