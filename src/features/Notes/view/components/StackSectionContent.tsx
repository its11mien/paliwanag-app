import type { StackEntry } from "@/features/Notes/model/types/notesView.types";
import { Badge } from "@/shared/components/Badge/Badge";

export interface StackSectionContentProps {
  entries: readonly StackEntry[];
}

export function StackSectionContent({ entries }: StackSectionContentProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {entries.map((entry) => (
        <div
          key={entry.name}
          className="flex flex-col gap-2 rounded-xl border border-black/10 bg-[#F7F9F8] p-4 dark:border-white/10 dark:bg-secondary/50"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-foreground">{entry.name}</h3>
            <Badge tone="neutral" size="sm">
              {entry.role}
            </Badge>
          </div>
          <p className="text-xs leading-relaxed text-tertiary sm:text-sm dark:text-foreground/70">
            {entry.detail}
          </p>
        </div>
      ))}
    </div>
  );
}
