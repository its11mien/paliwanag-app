"use client";

import { useId } from "react";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import type { NotesSectionId } from "@/features/Notes/model/types/notesView.types";

export interface CollapsibleSectionCardProps {
  id: NotesSectionId;
  title: string;
  SectionIcon: IconType;
  ChevronUpIcon: IconType;
  ChevronDownIcon: IconType;
  isExpanded: boolean;
  onToggle: (id: NotesSectionId) => void;
  dataTour?: string;
  children?: ReactNode;
}

export function CollapsibleSectionCard({
  id,
  title,
  SectionIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  isExpanded,
  onToggle,
  dataTour,
  children,
}: CollapsibleSectionCardProps) {
  const panelId = useId();

  return (
    <section
      id={id}
      data-tour={dataTour}
      aria-labelledby={`${panelId}-heading`}
      className="scroll-mt-24 overflow-hidden rounded-lg border border-line bg-surface transition-colors"
    >
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={() => onToggle(id)}
        className="flex min-h-[52px] w-full items-center justify-between gap-3 px-6 py-4 text-left transition-colors hover:bg-background/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary cursor-pointer"
      >
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface-2 text-text-2">
            <SectionIcon aria-hidden="true" className="h-4 w-4" />
          </span>
          <h2
            id={`${panelId}-heading`}
            className="font-serif text-xl font-medium tracking-tight text-text-1"
          >
            {title}
          </h2>
        </span>

        {isExpanded ? (
          <ChevronUpIcon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-tertiary"
          />
        ) : (
          <ChevronDownIcon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-tertiary"
          />
        )}
      </button>

      {isExpanded && (
        <div
          id={panelId}
          className="border-t border-line px-6 py-5"
        >
          {children}
        </div>
      )}
    </section>
  );
}
