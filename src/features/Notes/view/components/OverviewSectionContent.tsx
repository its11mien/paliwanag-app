import type { IconType } from "react-icons";
import type { OverviewPillar } from "@/features/Notes/model/types/notesView.types";
import type { ConfidenceTag } from "@/lib/types/notes.types";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";
import { SemanticMarker } from "@/shared/components/SemanticMarker/SemanticMarker";

export interface OverviewSectionContentProps {
  summary?: string;
  pillars: readonly OverviewPillar[];
  markerKind?: ConfidenceTag;
  markerLabel?: string;
  MarkerIcon?: IconType;
}

export function OverviewSectionContent({
  summary,
  pillars,
  markerKind,
  markerLabel,
  MarkerIcon,
}: OverviewSectionContentProps) {
  return (
    <div className="@container space-y-5">
      {(summary || (markerKind && markerLabel && MarkerIcon)) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          {summary && (
            <p className="max-w-[72ch] text-base leading-[1.65] text-text-2 lg:text-[17px]">
              <InlineCodeText text={summary} />
            </p>
          )}
          {markerKind && markerLabel && MarkerIcon && (
            <SemanticMarker
              kind={markerKind}
              label={markerLabel}
              Icon={MarkerIcon}
            />
          )}
        </div>
      )}

      <dl className="divide-y divide-line border-t border-b border-line">
        {pillars.map((pillar) => (
          <div
            key={pillar.tag}
            className="grid grid-cols-1 gap-1.5 py-4 @md:grid-cols-[88px_minmax(0,1fr)] @md:gap-6"
          >
            <dt className="pt-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-text-2">
              {pillar.tag}
            </dt>
            <dd className="max-w-[72ch] space-y-1">
              <p className="text-base font-semibold text-text-1">
                <InlineCodeText text={pillar.title} />
              </p>
              <p className="text-base leading-[1.65] text-text-2 lg:text-[17px]">
                <InlineCodeText text={pillar.detail} />
              </p>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
