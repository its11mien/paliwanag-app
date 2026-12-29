import type { OverviewPillar } from "@/features/Notes/model/types/notesView.types";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";

export interface OverviewSectionContentProps {
  summary?: string;
  pillars: readonly OverviewPillar[];
}

export function OverviewSectionContent({
  summary,
  pillars,
}: OverviewSectionContentProps) {
  return (
    <div className="@container space-y-5">
      {summary && (
        <p className="max-w-[72ch] text-base leading-[1.65] text-tertiary lg:text-[17px]">
          <InlineCodeText text={summary} />
        </p>
      )}

      <dl className="divide-y divide-line border-t border-b border-line">
        {pillars.map((pillar) => (
          <div
            key={pillar.tag}
            className="grid grid-cols-1 gap-1.5 py-4 @md:grid-cols-[88px_minmax(0,1fr)] @md:gap-6"
          >
            <dt className="pt-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              {pillar.tag}
            </dt>
            <dd className="max-w-[72ch] space-y-1">
              <p className="text-base font-semibold text-foreground">
                <InlineCodeText text={pillar.title} />
              </p>
              <p className="text-base leading-[1.65] text-foreground/85 lg:text-[17px]">
                <InlineCodeText text={pillar.detail} />
              </p>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
