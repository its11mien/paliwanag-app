"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import {
  formatExcludedCategoryLabel,
  formatNumber,
} from "@/features/FileReview/model/utils/fileReviewView.utils";
import type { ExcludedNoiseGroup } from "@/lib/types/repo.types";
import { Badge } from "@/shared/components/Badge/Badge";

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
    <div className="overflow-hidden rounded-2xl border border-black/10 bg-white transition-colors dark:border-white/10 dark:bg-[#0F2820]">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold text-foreground transition-colors hover:bg-primary/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary cursor-pointer dark:hover:bg-white/[0.03]"
      >
        <span className="inline-flex items-center gap-2.5">
          <FilterIcon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-tertiary dark:text-foreground/60"
          />
          <span>
            {titlePrefix} ({formatNumber(excludedCount)})
          </span>
        </span>
        {isOpen ? (
          <ChevronUpIcon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-tertiary dark:text-foreground/60"
          />
        ) : (
          <ChevronDownIcon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-tertiary dark:text-foreground/60"
          />
        )}
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="border-t border-black/10 px-5 py-4 dark:border-white/10"
        >
          {groups.length === 0 ? (
            <p className="text-sm text-tertiary dark:text-foreground/65">
              {emptyMessage}
            </p>
          ) : (
            <ul className="space-y-4">
              {groups.map((group) => (
                <li
                  key={group.category}
                  className="rounded-xl border border-black/5 bg-background/60 p-3.5 dark:border-white/10 dark:bg-black/15"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {formatExcludedCategoryLabel(group.category)}
                    </span>
                    <Badge tone="neutral" size="sm">
                      {formatNumber(group.count)}{" "}
                      {group.count === 1 ? fileUnit : filesUnit}
                    </Badge>
                  </div>

                  {group.samplePaths.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {group.samplePaths.map((samplePath) => (
                        <li
                          key={samplePath}
                          className="truncate font-mono text-xs text-tertiary dark:text-foreground/60"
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
