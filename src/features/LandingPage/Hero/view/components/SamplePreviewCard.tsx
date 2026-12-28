"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import { Badge } from "@/shared/components/Badge/Badge";
import { Button } from "@/shared/components/Button/Button";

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
      className="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface"
    >
      <div className="flex items-center justify-between gap-3 px-5 py-3.5">
        <span className="inline-flex min-w-0 items-center gap-2 font-mono text-sm font-medium text-foreground">
          <GithubIcon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-primary"
          />
          <span className="truncate">{repoName}</span>
        </span>
        <Badge tone="neutral">{sampleBadge}</Badge>
      </div>

      <article className="flex flex-col gap-3 px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            {decisionTitle}
          </h2>
          <Badge tone="success" withDot>
            {foundBadge}
          </Badge>
        </div>

        <div className="flex flex-col gap-1.5 border-l-2 border-primary/50 pl-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-primary">
            <CodeIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>{snippetPath}</span>
          </span>
          <code className="overflow-x-auto font-mono text-[13px] leading-relaxed text-foreground/85">
            {snippetCode}
          </code>
        </div>
      </article>

      <article className="flex flex-col gap-3 px-5 py-4">
        <span className="text-xs font-medium uppercase tracking-wider text-tertiary">
          {qaLabel}
        </span>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-foreground sm:text-base">
            {qaQuestion}
          </h3>
          <Button
            variant="outline"
            size="sm"
            aria-expanded={isAnswerRevealed}
            aria-controls={answerId}
            onClick={onToggleAnswer}
            rightIcon={
              isAnswerRevealed ? (
                <ChevronUpIcon className="h-4 w-4" />
              ) : (
                <ChevronDownIcon className="h-4 w-4" />
              )
            }
          >
            {isAnswerRevealed ? qaHideLabel : qaRevealLabel}
          </Button>
        </div>

        {isAnswerRevealed && (
          <p
            id={answerId}
            className="border-l-2 border-highlight bg-highlight-soft/40 px-3.5 py-2.5 text-sm leading-relaxed text-foreground"
          >
            {qaAnswer}
          </p>
        )}
      </article>
    </aside>
  );
}
