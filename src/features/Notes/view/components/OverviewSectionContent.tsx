import type { OverviewPillar } from "@/features/Notes/model/types/notesView.types";

export interface OverviewSectionContentProps {
  summary?: string;
  pillars: readonly OverviewPillar[];
}

export function OverviewSectionContent({
  summary,
  pillars,
}: OverviewSectionContentProps) {
  return (
    <div className="space-y-4">
      {summary && (
        <p className="text-sm leading-relaxed text-tertiary dark:text-foreground/75">
          {summary}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {pillars.map((pillar) => (
          <div
            key={pillar.tag}
            className="rounded-xl border border-black/10 bg-[#F7F9F8] p-4 dark:border-white/10 dark:bg-secondary/50"
          >
            <span className="font-mono text-xs font-semibold tracking-wider text-primary">
              {pillar.tag}
            </span>
            <h3 className="mt-2 text-sm font-semibold text-foreground">
              {pillar.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-tertiary sm:text-sm dark:text-foreground/70">
              {pillar.detail}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
