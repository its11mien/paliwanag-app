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
    <div className="grid grid-cols-1 divide-y divide-line rounded-lg border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <div className="px-5 py-4">
        <p className="font-mono text-xl font-semibold tracking-tight text-foreground">
          {formatNumber(totalFound)} {foundSuffix}
        </p>
        <p className="mt-1 text-xs text-tertiary">{foundSubtitle}</p>
      </div>

      <div className="px-5 py-4">
        <p className="font-mono text-xl font-semibold tracking-tight text-primary">
          {formatNumber(selectedCount)} {selectedSuffix}
        </p>
        <p className="mt-1 text-xs text-tertiary">{selectedSubtitle}</p>
      </div>

      <div className="px-5 py-4">
        <p className="font-mono text-xl font-semibold tracking-tight text-foreground">
          {formatNumber(excludedCount)} {excludedSuffix}
        </p>
        <p className="mt-1 text-xs text-tertiary">{excludedSubtitle}</p>
      </div>
    </div>
  );
}
