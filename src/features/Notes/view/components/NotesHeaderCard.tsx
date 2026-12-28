"use client";

import { useState } from "react";
import type { IconType } from "react-icons";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import { Button } from "@/shared/components/Button/Button";
import { cn } from "@/shared/utils/cn.utils";

export interface NotesHeaderCardProps {
  repoLabel: string;
  commitSha?: string;
  branch?: string;
  providerLabel?: string;
  generatedDateLabel?: string;
  evidenceSummaryLabel?: string;
  isSample: boolean;
  startTourLabel?: string;
  basedOnLabel: string;
  title: string;
  allExpanded: boolean;
  expandAllLabel: string;
  collapseAllLabel: string;
  practiceMode: boolean;
  practiceModeLabel: string;
  copiedGoogleDocs: boolean;
  copyGoogleDocsLabel: string;
  copiedGoogleDocsLabel: string;
  isDownloadingDocx: boolean;
  downloadDocxLabel: string;
  downloadingDocxLabel: string;
  disclaimer: string;
  exportError: string | null;
  CheckIcon: IconType;
  ChevronsDownIcon: IconType;
  ChevronsUpIcon: IconType;
  CopyIcon: IconType;
  DownloadIcon: IconType;
  GithubIcon: IconType;
  PracticeIcon: IconType;
  onStartTour?: () => void;
  onToggleExpandAll: () => void;
  onTogglePracticeMode: () => void;
  onCopyGoogleDocs: () => void;
  onDownloadDocx: () => void;
}

export function NotesHeaderCard({
  repoLabel,
  commitSha,
  branch,
  providerLabel,
  generatedDateLabel,
  evidenceSummaryLabel,
  isSample,
  startTourLabel,
  basedOnLabel,
  title,
  allExpanded,
  expandAllLabel,
  collapseAllLabel,
  practiceMode,
  practiceModeLabel,
  copiedGoogleDocs,
  copyGoogleDocsLabel,
  copiedGoogleDocsLabel,
  isDownloadingDocx,
  downloadDocxLabel,
  downloadingDocxLabel,
  disclaimer,
  exportError,
  CheckIcon,
  ChevronsDownIcon,
  ChevronsUpIcon,
  CopyIcon,
  DownloadIcon,
  GithubIcon,
  PracticeIcon,
  onStartTour,
  onToggleExpandAll,
  onTogglePracticeMode,
  onCopyGoogleDocs,
  onDownloadDocx,
}: NotesHeaderCardProps) {
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  return (
    <div className="mx-auto max-w-[1400px] px-5 pt-8 md:px-8 xl:px-10">
      <div className="border-b border-line pb-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-2.5">
            <div
              data-tour="file-filtering"
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-tertiary"
            >
              <span className="inline-flex items-center gap-1.5 font-mono font-medium text-foreground">
                <GithubIcon
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-primary"
                />
                <span>{repoLabel}</span>
              </span>
              {branch && <span className="font-mono">{branch}</span>}
              {commitSha && (
                <span className="font-mono text-primary">
                  {commitSha.slice(0, 7)}
                </span>
              )}
              <span>·</span>
              <span>{basedOnLabel}</span>
              {providerLabel && (
                <>
                  <span>·</span>
                  <span>{providerLabel}</span>
                </>
              )}
              {generatedDateLabel && (
                <>
                  <span>·</span>
                  <span>{generatedDateLabel}</span>
                </>
              )}
              {isSample && onStartTour && startTourLabel && (
                <>
                  <span>·</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onStartTour}
                    className="min-h-[44px] px-2 text-xs font-medium text-tertiary hover:text-primary"
                  >
                    {startTourLabel}
                  </Button>
                </>
              )}
            </div>

            <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              {title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-tertiary">
              {evidenceSummaryLabel && (
                <span className="font-medium text-foreground">
                  <span className="nb-mark">{evidenceSummaryLabel}</span>
                </span>
              )}
              <span>{disclaimer}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <div
              data-tour="export-options"
              className="flex flex-wrap items-center gap-2 sm:order-last"
            >
              <Button
                variant="primary"
                size="md"
                isLoading={isDownloadingDocx}
                loadingLabel={downloadingDocxLabel}
                leftIcon={<DownloadIcon className="h-4 w-4" />}
                onClick={onDownloadDocx}
                className="flex-1 sm:flex-none"
              >
                {downloadDocxLabel}
              </Button>

              <Button
                variant="outline"
                size="md"
                aria-expanded={mobileToolsOpen}
                onClick={() => setMobileToolsOpen((prev) => !prev)}
                className="shrink-0 sm:hidden"
              >
                {mobileToolsOpen
                  ? NOTES_CONSTANTS.HEADER.MOBILE_HIDE_TOOLS_LABEL
                  : NOTES_CONSTANTS.HEADER.MOBILE_MORE_LABEL}
              </Button>
            </div>

            <div
              className={cn(
                "flex-wrap items-center gap-2.5",
                mobileToolsOpen ? "flex" : "hidden sm:flex",
              )}
            >
              <Button
                variant="outline"
                size="sm"
                leftIcon={
                  allExpanded ? (
                    <ChevronsUpIcon className="h-4 w-4" />
                  ) : (
                    <ChevronsDownIcon className="h-4 w-4" />
                  )
                }
                onClick={onToggleExpandAll}
              >
                {allExpanded ? collapseAllLabel : expandAllLabel}
              </Button>

              <Button
                variant={practiceMode ? "primary" : "outline"}
                size="sm"
                aria-pressed={practiceMode}
                leftIcon={<PracticeIcon className="h-4 w-4" />}
                onClick={onTogglePracticeMode}
                className={cn(practiceMode && "font-semibold")}
              >
                {practiceModeLabel}
              </Button>

              <Button
                variant="outline"
                size="sm"
                aria-live="polite"
                leftIcon={
                  copiedGoogleDocs ? (
                    <CheckIcon className="h-4 w-4 text-success" />
                  ) : (
                    <CopyIcon className="h-4 w-4" />
                  )
                }
                onClick={onCopyGoogleDocs}
              >
                {copiedGoogleDocs ? copiedGoogleDocsLabel : copyGoogleDocsLabel}
              </Button>
            </div>
          </div>
        </div>

        {exportError && (
          <p
            role="alert"
            className="mt-4 rounded-md border border-danger/30 bg-danger-soft px-4 py-2.5 text-sm font-medium text-danger"
          >
            {exportError}
          </p>
        )}
      </div>
    </div>
  );
}
