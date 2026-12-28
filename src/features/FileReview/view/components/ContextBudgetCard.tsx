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
  continueLabel: string;
  changeRepoLabel: string;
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
  continueLabel,
  changeRepoLabel,
  ContinueIcon,
  onContinue,
  onChangeRepo,
}: ContextBudgetCardProps) {
  return (
    <aside className="rounded-2xl border border-black/10 bg-white p-6 transition-colors lg:sticky lg:top-20 dark:border-white/10 dark:bg-[#0F2820]">
      <h2 className="text-base font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-tertiary dark:text-foreground/70">
        {subtitle}
      </p>

      <div className="mt-6 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="font-medium text-foreground">
            {estimatedTokensLabel}
          </span>
          <span className="font-mono text-xs text-tertiary dark:text-foreground/75">
            {formattedTokenBudget}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={progressAriaLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={budgetPercent}
          className="h-2.5 w-full overflow-hidden rounded-full bg-primary/15 dark:bg-white/10"
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${budgetPercent}%` }}
          />
        </div>

        {isTruncated && (
          <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs font-medium text-warning">
            {truncatedNotice}
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <Button
          variant="primary"
          fullWidth
          rightIcon={<ContinueIcon className="h-4 w-4" />}
          onClick={onContinue}
          className="min-h-[44px] rounded-xl font-semibold"
        >
          {continueLabel}
        </Button>

        <button
          type="button"
          onClick={onChangeRepo}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl text-sm font-medium text-tertiary transition-colors hover:bg-primary/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer dark:text-foreground/70 dark:hover:bg-white/5 dark:hover:text-foreground"
        >
          {changeRepoLabel}
        </button>
      </div>
    </aside>
  );
}
