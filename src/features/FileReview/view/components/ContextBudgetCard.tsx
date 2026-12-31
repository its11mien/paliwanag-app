import type { IconType } from "react-icons";
import { Button } from "@/shared/components/Button/Button";

export interface ContextBudgetCardProps {
  title: string;
  subtitle: string;
  estimatedTokensLabel: string;
  formattedTokenBudget: string;
  budgetPercent: number;
  progressAriaLabel: string;
  isTruncated: boolean;
  truncatedNotice: string;
  skippedFiles?: readonly string[];
  skippedFilesLabel?: string;
  continueLabel: string;
  changeRepoLabel: string;
  isContinuing?: boolean;
  ContinueIcon: IconType;
  onContinue: () => void;
  onChangeRepo: () => void;
}

export function ContextBudgetCard({
  title,
  subtitle,
  estimatedTokensLabel,
  formattedTokenBudget,
  budgetPercent,
  progressAriaLabel,
  isTruncated,
  truncatedNotice,
  skippedFiles,
  skippedFilesLabel,
  continueLabel,
  changeRepoLabel,
  isContinuing = false,
  ContinueIcon,
  onContinue,
  onChangeRepo,
}: ContextBudgetCardProps) {
  return (
    <aside className="rounded-lg border border-line bg-surface p-6 lg:sticky lg:top-20">
      <h2 className="text-base font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-tertiary">{subtitle}</p>

      <div className="mt-6 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-medium text-foreground">
            {estimatedTokensLabel}
          </span>
          <span className="font-mono text-xs text-tertiary">
            {formattedTokenBudget} tokens used
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={progressAriaLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={budgetPercent}
          className="h-2 w-full overflow-hidden rounded-full bg-line"
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${budgetPercent}%` }}
          />
        </div>

        {isTruncated && (
          <div className="space-y-2 rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-xs font-medium text-warning">
            <p>{truncatedNotice}</p>
            {skippedFiles && skippedFiles.length > 0 && skippedFilesLabel && (
              <details className="font-normal">
                <summary className="cursor-pointer select-none font-medium">
                  {skippedFilesLabel} ({skippedFiles.length})
                </summary>
                <ul className="mt-1.5 max-h-32 space-y-0.5 overflow-y-auto font-mono text-[11px] opacity-90">
                  {skippedFiles.slice(0, 12).map((path) => (
                    <li key={path} className="truncate">
                      {path}
                    </li>
                  ))}
                  {skippedFiles.length > 12 && (
                    <li>+{skippedFiles.length - 12} more</li>
                  )}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-2.5">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isContinuing}
          rightIcon={<ContinueIcon className="h-4 w-4" />}
          onClick={onContinue}
        >
          {continueLabel}
        </Button>

        <Button variant="ghost" fullWidth onClick={onChangeRepo}>
          {changeRepoLabel}
        </Button>
      </div>
    </aside>
  );
}
