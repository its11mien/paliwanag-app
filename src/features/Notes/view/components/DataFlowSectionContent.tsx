import { stripStepNumberPrefix } from "@/features/Notes/model/utils/notesView.utils";
import type { NoteItem } from "@/lib/types/notes.types";

export interface DataFlowSectionContentProps {
  items: readonly NoteItem[];
}

export function DataFlowSectionContent({ items }: DataFlowSectionContentProps) {
  return (
    <ol className="space-y-3.5">
      {items.map((item, index) => (
        <li
          key={item.title}
          className="flex items-start gap-3.5 rounded-xl border border-black/10 bg-[#F7F9F8] p-4 dark:border-white/10 dark:bg-secondary/50"
        >
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              {stripStepNumberPrefix(item.title)}
            </h3>
            <p className="text-xs leading-relaxed text-tertiary sm:text-sm dark:text-foreground/70">
              {item.detail}
            </p>
            {item.fileRef && (
              <p className="pt-0.5 font-mono text-xs text-primary">
                {item.fileRef}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
