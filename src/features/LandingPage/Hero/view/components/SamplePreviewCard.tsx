"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import { Badge } from "@/shared/components/Badge/Badge";

export interface SamplePreviewCardProps {
  repoName: string;
  sampleBadge: string;
  decisionTitle: string;
  foundBadge: string;
  snippetPath: string;
  snippetCode: string;
  qaLabel: string;
  qaQuestion: string;
  qaRevealLabel: string;
  qaHideLabel: string;
  qaAnswer: string;
  isAnswerRevealed: boolean;
  GithubIcon: IconType;
  CodeIcon: IconType;
  ChevronUpIcon: IconType;
  ChevronDownIcon: IconType;
  onToggleAnswer: () => void;
}

export function SamplePreviewCard({
  repoName,
  sampleBadge,
  decisionTitle,
  foundBadge,
  snippetPath,
  snippetCode,
  qaLabel,
  qaQuestion,
  qaRevealLabel,
  qaHideLabel,
  qaAnswer,
  isAnswerRevealed,
  GithubIcon,
  CodeIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  onToggleAnswer,
}: SamplePreviewCardProps) {
  const answerId = useId();

  return (
    <aside
      aria-label={sampleBadge}
      className="flex flex-col gap-4 rounded-2xl border border-tertiary/25 bg-background p-5 shadow-lg sm:p-6 dark:border-tertiary/35 dark:bg-[#0f2920]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-tertiary/15 pb-3.5 dark:border-tertiary/25">
        <span className="inline-flex min-w-0 items-center gap-2 font-mono text-sm font-medium text-foreground">
          <GithubIcon aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate">{repoName}</span>
        </span>
        <Badge tone="neutral">{sampleBadge}</Badge>
      </div>

      <article className="flex flex-col gap-3 rounded-xl border border-tertiary/20 bg-primary/[0.04] p-4 dark:border-tertiary/30 dark:bg-secondary/65">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground sm:text-base">
            {decisionTitle}
          </h2>
          <Badge tone="success" withDot>
            {foundBadge}
          </Badge>
        </div>

        <div className="flex flex-col gap-1.5 rounded-lg border border-tertiary/20 bg-background/90 px-3 py-2.5 dark:border-tertiary/30 dark:bg-secondary/90">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-primary">
            <CodeIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>{snippetPath}</span>
          </span>
          <code className="overflow-x-auto font-mono text-xs leading-relaxed text-foreground/85">
            {snippetCode}
          </code>
        </div>
      </article>

      <article className="flex flex-col gap-3 rounded-xl border border-tertiary/20 bg-background/80 p-4 dark:border-tertiary/30 dark:bg-secondary/50">
        <span className="text-xs font-medium uppercase tracking-wider text-tertiary dark:text-foreground/60">
          {qaLabel}
        </span>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-foreground sm:text-base">
            {qaQuestion}
          </h3>
          <button
            type="button"
            aria-expanded={isAnswerRevealed}
            aria-controls={answerId}
            onClick={onToggleAnswer}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <span>{isAnswerRevealed ? qaHideLabel : qaRevealLabel}</span>
            {isAnswerRevealed ? (
              <ChevronUpIcon aria-hidden="true" className="h-4 w-4" />
            ) : (
              <ChevronDownIcon aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </div>

        {isAnswerRevealed && (
          <p
            id={answerId}
            className="rounded-lg border-l-2 border-primary bg-primary/[0.07] px-3.5 py-2.5 text-sm leading-relaxed text-foreground dark:bg-accent/10"
          >
            {qaAnswer}
          </p>
        )}
      </article>
    </aside>
  );
}
