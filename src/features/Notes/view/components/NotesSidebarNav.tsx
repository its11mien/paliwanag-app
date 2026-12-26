import type { IconType } from "react-icons";
import {
  FiBookOpen,
  FiGitBranch,
  FiHelpCircle,
  FiLayers,
  FiSliders,
} from "react-icons/fi";
import type {
  NotesNavEntry,
  NotesSectionIconKey,
  NotesSectionId,
} from "@/features/Notes/model/types/notesView.types";
import { cn } from "@/shared/utils/cn.utils";

const SECTION_ICONS: Record<NotesSectionIconKey, IconType> = {
  overview: FiBookOpen,
  stack: FiLayers,
  "data-flow": FiGitBranch,
  "trade-offs": FiSliders,
  "interview-qas": FiHelpCircle,
};

export interface NotesSidebarNavProps {
  entries: readonly NotesNavEntry[];
  ariaLabel: string;
  activeSection: NotesSectionId;
  onSelectSection: (id: NotesSectionId) => void;
}

export function NotesSidebarNav({
  entries,
  ariaLabel,
  activeSection,
  onSelectSection,
}: NotesSidebarNavProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className="rounded-2xl border border-black/10 bg-white p-3 transition-colors lg:sticky lg:top-20 dark:border-white/10 dark:bg-[#0F2820]"
    >
      <ul className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col">
        {entries.map((entry) => {
          const isActive = activeSection === entry.id;
          const Icon = SECTION_ICONS[entry.icon];

          return (
            <li key={entry.id} className="shrink-0 lg:shrink">
              <button
                type="button"
                aria-current={isActive ? "true" : undefined}
                onClick={() => onSelectSection(entry.id)}
                className={cn(
                  "flex min-h-[44px] w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
                  isActive
                    ? "bg-primary/12 font-semibold text-primary dark:bg-[#5EE6B0]/15 dark:text-[#5EE6B0]"
                    : "text-tertiary hover:bg-primary/[0.04] hover:text-foreground dark:text-foreground/70 dark:hover:bg-white/5 dark:hover:text-foreground",
                )}
              >
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{entry.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
