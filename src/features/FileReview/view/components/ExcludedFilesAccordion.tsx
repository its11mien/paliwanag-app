"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import {
  formatExcludedCategoryLabel,
  formatNumber,
} from "@/features/FileReview/model/utils/fileReviewView.utils";
import type { ExcludedNoiseGroup } from "@/lib/types/repo.types";

export interface ExcludedFilesAccordionProps {
  groups: readonly ExcludedNoiseGroup[];
  excludedCount: number;
  isOpen: boolean;
  onToggle: () => void;
  titlePrefix: string;
  emptyMessage: string;
  fileUnit: string;
  filesUnit: string;
  FilterIcon: IconType;
  ChevronUpIcon: IconType;
  ChevronDownIcon: IconType;
}

export function ExcludedFilesAccordion({
  groups,
  excludedCount,
  isOpen,
  onToggle,
  titlePrefix,
  emptyMessage,
  fileUnit,
  filesUnit,
  FilterIcon,
  ChevronUpIcon,
  ChevronDownIcon,
}: ExcludedFilesAccordionProps) {
  const panelId = useId();

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex min-h-[48px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left text-sm font-semibold text-foreground transition-colors hover:bg-background/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary cursor-pointer"
      >
        <span className="inline-flex items-center gap-2.5">
          <FilterIcon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-tertiary"
          />
          <span>
            {titlePrefix} ({formatNumber(excludedCount)})
          </span>
        </span>
        {isOpen ? (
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

      {isOpen && (
        <div id={panelId} className="border-t border-line">
          {groups.length === 0 ? (
            <p className="px-5 py-4 text-sm text-tertiary">{emptyMessage}</p>
          ) : (
            <ul className="divide-y divide-line">
              {groups.map((group) => (
                <li key={group.category} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {formatExcludedCategoryLabel(group.category)}
                    </span>
                    <span className="font-mono text-xs text-tertiary">
                      {formatNumber(group.count)}{" "}
                      {group.count === 1 ? fileUnit : filesUnit}
                    </span>
                  </div>

                  {group.samplePaths.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {group.samplePaths.map((samplePath) => (
                        <li
                          key={samplePath}
                          className="truncate font-mono text-xs text-tertiary"
                        >
                          {samplePath}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
