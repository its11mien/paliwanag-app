"use client";

import { useState } from "react";
import type { IconType } from "react-icons";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type {
  NotesNavEntry,
  NotesSectionIconKey,
  NotesSectionId,
} from "@/features/Notes/model/types/notesView.types";
import { Button } from "@/shared/components/Button/Button";
import { cn } from "@/shared/utils/cn.utils";

export interface NotesSidebarNavProps {
  entries: readonly NotesNavEntry[];
  sectionIcons: Record<NotesSectionIconKey, IconType>;
  ariaLabel: string;
  activeSection: NotesSectionId;
  onSelectSection: (id: NotesSectionId) => void;
}

export function NotesSidebarNav({
  entries,
  sectionIcons,
  ariaLabel,
  activeSection,
  onSelectSection,
}: NotesSidebarNavProps) {
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const activeIndex = Math.max(
    0,
    entries.findIndex((entry) => entry.id === activeSection),
  );
  const progressPercent =
    entries.length > 1
      ? Math.round(((activeIndex + 1) / entries.length) * 100)
      : 100;

  return (
    <>
      <nav
        aria-label={ariaLabel}
        data-tour="chapters-nav"
        className="sticky top-16 z-20 -mx-5 border-b border-line bg-background px-5 py-2 [@media(max-height:460px)]:top-12 lg:sticky lg:top-20 lg:mx-0 lg:rounded-lg lg:border lg:bg-surface lg:p-3"
      >
        {/* Reading progress line (desktop) */}
        <div className="mb-3 hidden space-y-1.5 px-2 pt-1 lg:block">
          <div className="flex items-center justify-between text-xs text-tertiary">
            <span className="font-mono uppercase tracking-wider">
              {NOTES_CONSTANTS.SIDEBAR.CHAPTERS_LABEL}
            </span>
            <span className="font-mono">
              {activeIndex + 1} / {entries.length}
            </span>
          </div>
          <div className="h-0.5 w-full overflow-hidden rounded-full bg-line">
            <div
              className="h-full bg-sem-emerald-rule transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Mobile row: horizontal chips + Chapters bottom-sheet button */}
        <div className="flex items-center gap-2 lg:block">
          <ul className="flex flex-1 flex-row gap-1.5 overflow-x-auto lg:flex-col">
            {entries.map((entry, idx) => {
              const isActive = activeSection === entry.id;
              const Icon = sectionIcons[entry.icon];

              return (
                <li key={entry.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    aria-current={isActive ? "true" : undefined}
                    onClick={() => onSelectSection(entry.id)}
                    className={cn(
                      "flex min-h-[40px] w-full items-center gap-2 whitespace-nowrap rounded-md border-l-2 px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-2 cursor-pointer",
                      isActive
                        ? "border-text-2 bg-surface-2 font-medium text-text-1"
                        : "border-transparent text-text-3 hover:bg-surface-2/60 hover:text-text-1",
                    )}
                  >
                    <span className="hidden font-mono text-xs text-tertiary lg:inline">
                      0{idx + 1}
                    </span>
                    <Icon aria-hidden="true" className="h-4 w-4 shrink-0 lg:hidden" />
                    <span>{entry.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setMobileSheetOpen(true)}
            className="min-h-[40px] shrink-0 lg:hidden"
          >
            {NOTES_CONSTANTS.SIDEBAR.CHAPTERS_LABEL}
          </Button>
        </div>
      </nav>

      {/* Mobile Chapters bottom sheet */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={NOTES_CONSTANTS.SIDEBAR.CHAPTERS_LABEL}
          data-lenis-prevent
          className="fixed inset-0 z-[90] flex items-end bg-foreground/40 lg:hidden dark:bg-black/65"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            data-lenis-prevent
            onClick={(event) => event.stopPropagation()}
            className="w-full rounded-t-xl border-t border-line bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
          >
            <div className="mb-3 flex items-center justify-between border-b border-line pb-2.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-tertiary">
                {NOTES_CONSTANTS.SIDEBAR.JUMP_TO_CHAPTER_LABEL}
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMobileSheetOpen(false)}
              >
                {NOTES_CONSTANTS.SIDEBAR.CLOSE_LABEL}
              </Button>
            </div>
            <ol className="divide-y divide-line">
              {entries.map((entry, idx) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection(entry.id);
                      setMobileSheetOpen(false);
                    }}
                    className={cn(
                      "flex min-h-[48px] w-full items-center gap-3 text-left text-base cursor-pointer",
                      activeSection === entry.id
                        ? "font-semibold text-text-1"
                        : "text-text-2",
                    )}
                  >
                    <span className="font-mono text-xs text-tertiary">
                      0{idx + 1}
                    </span>
                    <span>{entry.label}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
