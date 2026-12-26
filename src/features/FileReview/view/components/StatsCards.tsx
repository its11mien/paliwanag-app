import { formatNumber } from "@/features/FileReview/model/utils/fileReviewView.utils";

export interface StatsCardsProps {
  totalFound: number;
  selectedCount: number;
  excludedCount: number;
  foundSuffix: string;
  foundSubtitle: string;
  selectedSuffix: string;
  selectedSubtitle: string;
  excludedSuffix: string;
  excludedSubtitle: string;
}

export function StatsCards({
  totalFound,
  selectedCount,
  excludedCount,
  foundSuffix,
  foundSubtitle,
  selectedSuffix,
  selectedSubtitle,
  excludedSuffix,
  excludedSubtitle,
}: StatsCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-black/10 bg-white p-5 transition-colors dark:border-white/10 dark:bg-[#0F2820]">
        <p className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {formatNumber(totalFound)} {foundSuffix}
        </p>
        <p className="mt-1 text-xs text-tertiary dark:text-foreground/65">
          {foundSubtitle}
        </p>
      </div>

      <div className="rounded-2xl border border-black/10 bg-white p-5 transition-colors dark:border-white/10 dark:bg-[#0F2820]">
        <p className="text-xl font-bold tracking-tight text-primary sm:text-2xl">
          {formatNumber(selectedCount)} {selectedSuffix}
        </p>
        <p className="mt-1 text-xs text-tertiary dark:text-foreground/65">
          {selectedSubtitle}
        </p>
      </div>

      <div className="rounded-2xl border border-black/10 bg-white p-5 transition-colors dark:border-white/10 dark:bg-[#0F2820]">
        <p className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {formatNumber(excludedCount)} {excludedSuffix}
        </p>
        <p className="mt-1 text-xs text-tertiary dark:text-foreground/65">
          {excludedSubtitle}
        </p>
      </div>
    </div>
  );
}
