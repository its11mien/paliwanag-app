"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import {
  formatBytes,
  formatNumber,
  resolveFileCategoryBadge,
} from "@/features/FileReview/model/utils/fileReviewView.utils";
import type { RepoFile } from "@/lib/types/repo.types";
import { Badge } from "@/shared/components/Badge/Badge";

export interface SelectedFilesListProps {
  files: readonly RepoFile[];
  expandedFilePath: string | null;
  onToggleFile: (path: string) => void;
  title: string;
  hint: string;
  emptyMessage: string;
  reasonLabel: string;
  tokensLabel: string;
  FileIcon: IconType;
  ChevronUpIcon: IconType;
  ChevronDownIcon: IconType;
}

export function SelectedFilesList({
  files,
  expandedFilePath,
  onToggleFile,
  title,
  hint,
  emptyMessage,
  reasonLabel,
  tokensLabel,
  FileIcon,
  ChevronUpIcon,
  ChevronDownIcon,
}: SelectedFilesListProps) {
  const listId = useId();

  return (
    <section
      aria-labelledby={`${listId}-heading`}
      className="overflow-hidden rounded-2xl border border-black/10 bg-white transition-colors dark:border-white/10 dark:bg-[#0F2820]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 px-5 py-4 dark:border-white/10">
        <h2
          id={`${listId}-heading`}
          className="text-base font-semibold tracking-tight text-foreground"
        >
          {title}
        </h2>
        <p className="text-xs text-tertiary dark:text-foreground/60">{hint}</p>
      </div>

      {files.length === 0 ? (
        <p className="px-5 py-8 text-sm text-tertiary dark:text-foreground/65">
          {emptyMessage}
        </p>
      ) : (
        <ul className="divide-y divide-black/10 dark:divide-white/10">
          {files.map((file, index) => {
            const isExpanded = expandedFilePath === file.path;
            const detailId = `${listId}-detail-${index}`;
            const badge = resolveFileCategoryBadge(file.path, file.signalReason);

            return (
              <li key={file.path}>
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={detailId}
                  onClick={() => onToggleFile(file.path)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-primary/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary cursor-pointer dark:hover:bg-white/[0.03]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <FileIcon
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-primary"
                    />
                    <span className="truncate font-mono text-xs font-medium text-foreground sm:text-sm">
                      {file.path}
                    </span>
                    <Badge tone={badge.tone} size="sm" className="shrink-0">
                      {badge.label}
                    </Badge>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-xs text-tertiary dark:text-foreground/60">
                      {formatBytes(file.size)}
                    </span>
                    {isExpanded ? (
                      <ChevronUpIcon
                        aria-hidden="true"
                        className="h-4 w-4 text-tertiary dark:text-foreground/60"
                      />
                    ) : (
                      <ChevronDownIcon
                        aria-hidden="true"
                        className="h-4 w-4 text-tertiary dark:text-foreground/60"
                      />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div
                    id={detailId}
                    className="border-t border-black/5 bg-primary/[0.03] px-5 py-3.5 text-xs sm:text-sm dark:border-white/5 dark:bg-black/15"
                  >
                    <p className="text-foreground">
                      <span className="font-semibold">{reasonLabel}</span>{" "}
                      <span className="text-tertiary dark:text-foreground/75">
                        {file.signalReason}
                      </span>
                    </p>
                    <p className="mt-1 font-mono text-xs text-tertiary dark:text-foreground/65">
                      <span className="font-sans font-semibold text-foreground">
                        {tokensLabel}
                      </span>{" "}
                      ~{formatNumber(file.estimatedTokens)}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
