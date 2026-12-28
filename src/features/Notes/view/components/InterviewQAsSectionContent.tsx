"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import { getEvidenceBadgeMeta } from "@/features/Notes/model/utils/notesView.utils";
import type { InterviewQA } from "@/lib/types/notes.types";
import { Badge } from "@/shared/components/Badge/Badge";
import { cn } from "@/shared/utils/cn.utils";

export interface InterviewQAsSectionContentProps {
  qas: readonly InterviewQA[];
  practiceMode: boolean;
  revealedQAs: ReadonlySet<number>;
  masteredQAs: ReadonlySet<number>;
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
}

export function InterviewQAsSectionContent({
  qas,
  practiceMode,
  revealedQAs,
  masteredQAs,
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
}: InterviewQAsSectionContentProps) {
  const baseId = useId();

  return (
    <div className="space-y-4">
      {practiceMode && (
        <div className="rounded-xl border border-primary/25 bg-primary/[0.06] p-4 dark:border-[#5EE6B0]/25 dark:bg-[#5EE6B0]/10">
          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="font-semibold text-foreground">
              {practiceProgressLabel}
            </span>
            <span className="font-mono font-semibold text-primary">
              {masteredCount} / {qas.length} {gotItSuffix}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label={progressAriaLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={practicePercent}
            className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-primary/15 dark:bg-white/15"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${practicePercent}%` }}
            />
          </div>
        </div>
      )}

      <ol className="space-y-3">
        {qas.map((qa, index) => {
          const isRevealed = revealedQAs.has(index);
          const isMastered = masteredQAs.has(index);
          const answerId = `${baseId}-qa-${index}`;
          const badge = getEvidenceBadgeMeta(qa.tag);

          return (
            <li
              key={qa.id}
              className="overflow-hidden rounded-xl border border-black/10 bg-[#F7F9F8] transition-colors dark:border-white/10 dark:bg-secondary/50"
            >
              <button
                type="button"
                aria-expanded={isRevealed}
                aria-controls={answerId}
                onClick={() => onToggleRevealQA(index)}
                className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-primary/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary cursor-pointer dark:hover:bg-white/[0.03]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className={cn(
                      "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold",
                      isMastered
                        ? "bg-success text-white dark:bg-[#5EE6B0] dark:text-[#0B1F18]"
                        : "bg-primary/15 text-primary dark:bg-[#5EE6B0]/15 dark:text-[#5EE6B0]",
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {qa.question}
                  </span>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary">
                  <span>{isRevealed ? hideLabel : revealLabel}</span>
                  {isRevealed ? (
                    <ChevronUpIcon aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <ChevronDownIcon aria-hidden="true" className="h-4 w-4" />
                  )}
                </span>
              </button>

              {isRevealed && (
                <div
                  id={answerId}
                  className="space-y-3 border-t border-black/10 bg-white px-4 py-4 dark:border-white/10 dark:bg-[#0F2820]"
                >
                  <p className="text-sm leading-relaxed text-foreground">
                    {qa.answer}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge tone={badge.tone} size="sm" withDot>
                        {badge.label}
                      </Badge>
                      {qa.fileRef && (
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-primary">
                          <CodeIcon aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>{qa.fileRef}</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      aria-pressed={isMastered}
                      onClick={() => onToggleMasteredQA(index)}
                      className={cn(
                        "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
                        isMastered
                          ? "border-success bg-success-soft text-success dark:border-[#5EE6B0] dark:bg-[#5EE6B0]/15 dark:text-[#5EE6B0]"
                          : "border-black/15 bg-background text-foreground hover:border-primary hover:text-primary dark:border-white/15 dark:bg-secondary/70",
                      )}
                    >
                      <CheckIcon aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>
                        {isMastered ? masteredLabel : markMasteredLabel}
                      </span>
                    </button>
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
