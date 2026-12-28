"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import {
  formatBytes,
  formatNumber,
} from "@/features/FileReview/model/utils/fileReviewView.utils";
import type { RepoFile } from "@/lib/types/repo.types";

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
      className="overflow-hidden rounded-lg border border-line bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
        <h2
          id={`${listId}-heading`}
          className="text-base font-semibold tracking-tight text-foreground"
        >
          {title}
        </h2>
        <p className="text-xs text-tertiary">{hint}</p>
      </div>

      {files.length === 0 ? (
        <p className="px-5 py-8 text-sm text-tertiary">{emptyMessage}</p>
      ) : (
        <ul className="divide-y divide-line">
          {files.map((file, index) => {
            const isExpanded = expandedFilePath === file.path;
            const detailId = `${listId}-detail-${index}`;

            return (
              <li key={file.path}>
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={detailId}
                  onClick={() => onToggleFile(file.path)}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-background/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary cursor-pointer"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <FileIcon
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-primary"
                    />
                    <span className="truncate font-mono text-sm text-foreground">
                      {file.path}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-xs text-tertiary">
                      {formatBytes(file.size)}
                    </span>
                    {isExpanded ? (
                      <ChevronUpIcon
                        aria-hidden="true"
                        className="h-4 w-4 text-tertiary"
                      />
                    ) : (
                      <ChevronDownIcon
                        aria-hidden="true"
                        className="h-4 w-4 text-tertiary"
                      />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div
                    id={detailId}
                    className="border-t border-line bg-background px-5 py-3.5 text-sm"
                  >
                    <p className="text-foreground">
                      <span className="font-medium">{reasonLabel}</span>{" "}
                      <span className="text-tertiary">{file.signalReason}</span>
                    </p>
                    <p className="mt-1 font-mono text-xs text-tertiary">
                      <span className="font-sans font-medium text-foreground">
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
