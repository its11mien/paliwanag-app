"use client";

import { useId } from "react";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import {
  FiBookOpen,
  FiChevronDown,
  FiChevronUp,
  FiGitBranch,
  FiHelpCircle,
  FiLayers,
  FiSliders,
} from "react-icons/fi";
import type {
  NotesSectionIconKey,
  NotesSectionId,
} from "@/features/Notes/model/types/notesView.types";

const CARD_ICONS: Record<NotesSectionIconKey, IconType> = {
  overview: FiBookOpen,
  stack: FiLayers,
  "data-flow": FiGitBranch,
  "trade-offs": FiSliders,
  "interview-qas": FiHelpCircle,
};

export interface CollapsibleSectionCardProps {
  id: NotesSectionId;
  title: string;
  icon: NotesSectionIconKey;
  isExpanded: boolean;
  onToggle: (id: NotesSectionId) => void;
  children?: ReactNode;
}

export function CollapsibleSectionCard({
  id,
  title,
  icon,
  isExpanded,
  onToggle,
  children,
}: CollapsibleSectionCardProps) {
  const panelId = useId();
  const Icon = CARD_ICONS[icon];

  return (
    <section
      id={id}
      aria-labelledby={`${panelId}-heading`}
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-black/10 bg-white transition-colors dark:border-white/10 dark:bg-[#0F2820]"
    >
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={() => onToggle(id)}
        className="flex min-h-[52px] w-full items-center justify-between gap-3 px-6 py-4 text-left transition-colors hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary cursor-pointer dark:hover:bg-white/[0.03]"
      >
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-[#5EE6B0]/12 dark:text-[#5EE6B0]">
            <Icon aria-hidden="true" className="h-4 w-4" />
          </span>
          <h2
            id={`${panelId}-heading`}
            className="text-base font-bold tracking-tight text-foreground sm:text-lg"
          >
            {title}
          </h2>
        </span>

        {isExpanded ? (
          <FiChevronUp
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-tertiary dark:text-foreground/60"
          />
        ) : (
          <FiChevronDown
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-tertiary dark:text-foreground/60"
          />
        )}
      </button>

      {isExpanded && (
        <div
          id={panelId}
          className="border-t border-black/10 px-6 py-5 dark:border-white/10"
        >
          {children}
        </div>
      )}
    </section>
  );
}
