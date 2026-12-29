import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { StackEntry } from "@/features/Notes/model/types/notesView.types";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";

export interface StackSectionContentProps {
  entries: readonly StackEntry[];
}

export function StackSectionContent({ entries }: StackSectionContentProps) {
  return (
    <div className="@container divide-y divide-line border-t border-b border-line">
      <div className="hidden py-2.5 text-xs font-medium uppercase tracking-wider text-tertiary @md:grid @md:grid-cols-[200px_140px_minmax(0,1fr)] @md:gap-5">
        <span>{NOTES_CONSTANTS.SECTIONS.STACK_COLUMNS.TECHNOLOGY}</span>
        <span>{NOTES_CONSTANTS.SECTIONS.STACK_COLUMNS.ROLE}</span>
        <span>{NOTES_CONSTANTS.SECTIONS.STACK_COLUMNS.WHY_CHOSEN}</span>
      </div>
      {entries.map((entry) => (
        <div
          key={entry.name}
          className="grid grid-cols-1 gap-1.5 py-3.5 @md:grid-cols-[200px_140px_minmax(0,1fr)] @md:items-baseline @md:gap-5"
        >
          <p className="text-base font-semibold text-foreground [overflow-wrap:anywhere]">
            <InlineCodeText text={entry.name} />
          </p>
          <p className="font-mono text-xs text-primary">{entry.role}</p>
          <p className="max-w-[72ch] text-sm leading-[1.65] text-foreground/85 sm:text-base">
            <InlineCodeText text={entry.detail} />
          </p>
        </div>
      ))}
    </div>
  );
}
