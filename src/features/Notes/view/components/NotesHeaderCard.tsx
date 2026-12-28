import type { IconType } from "react-icons";
import { Badge } from "@/shared/components/Badge/Badge";
import { Button } from "@/shared/components/Button/Button";
import { cn } from "@/shared/utils/cn.utils";

export interface NotesHeaderCardProps {
  repoLabel: string;
  isSample: boolean;
  sampleBadgeLabel: string;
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
  AlertIcon: IconType;
  CheckIcon: IconType;
  ChevronsDownIcon: IconType;
  ChevronsUpIcon: IconType;
  CompassIcon: IconType;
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
  isSample,
  sampleBadgeLabel,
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
  AlertIcon,
  CheckIcon,
  ChevronsDownIcon,
  ChevronsUpIcon,
  CompassIcon,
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
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-8 md:px-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white transition-colors dark:border-white/10 dark:bg-[#0F2820]">
        <div className="flex flex-col justify-between gap-6 p-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div
              data-tour="file-filtering"
              className="flex flex-wrap items-center gap-2.5"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-background px-3 py-1 font-mono text-xs font-medium text-foreground dark:border-white/15 dark:bg-secondary/70">
                <GithubIcon aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
                <span>{repoLabel}</span>
              </span>
              {isSample && (
                <Badge tone="warning" size="sm">
                  {sampleBadgeLabel}
                </Badge>
              )}
              <span className="text-xs text-tertiary dark:text-foreground/65">
                {basedOnLabel}
              </span>
              {isSample && onStartTour && startTourLabel && (
                <button
                  type="button"
                  onClick={onStartTour}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/8 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:border-primary/50 hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer dark:border-[#5EE6B0]/30 dark:bg-[#5EE6B0]/10 dark:text-[#5EE6B0] dark:hover:border-[#5EE6B0]/55 dark:hover:bg-[#5EE6B0]/20"
                >
                  <CompassIcon aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{startTourLabel}</span>
                </button>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              {title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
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
              className="min-h-[44px] rounded-xl px-3.5"
            >
              {allExpanded ? collapseAllLabel : expandAllLabel}
            </Button>

            <Button
              variant={practiceMode ? "primary" : "outline"}
              size="sm"
              aria-pressed={practiceMode}
              leftIcon={<PracticeIcon className="h-4 w-4" />}
              onClick={onTogglePracticeMode}
              className={cn(
                "min-h-[44px] rounded-xl px-3.5",
                practiceMode && "font-semibold",
              )}
            >
              {practiceModeLabel}
            </Button>

            <div
              data-tour="export-options"
              className="inline-flex flex-wrap items-center gap-2.5"
            >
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
                className="min-h-[44px] rounded-xl px-3.5"
              >
                {copiedGoogleDocs ? copiedGoogleDocsLabel : copyGoogleDocsLabel}
              </Button>

              <Button
                variant="primary"
                size="sm"
                isLoading={isDownloadingDocx}
                loadingLabel={downloadingDocxLabel}
                leftIcon={<DownloadIcon className="h-4 w-4" />}
                onClick={onDownloadDocx}
                className="min-h-[44px] rounded-xl px-4 font-semibold"
              >
                {downloadDocxLabel}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 border-t border-warning/20 bg-warning-soft/80 px-6 py-3 text-xs font-medium text-warning dark:border-warning/30 dark:bg-warning/15 dark:text-[#F5C563]">
          <AlertIcon aria-hidden="true" className="h-4 w-4 shrink-0" />
          <p>{disclaimer}</p>
        </div>

        {exportError && (
          <p
            role="alert"
            className="border-t border-danger/20 bg-danger-soft px-6 py-2.5 text-xs font-medium text-danger"
          >
            {exportError}
          </p>
        )}
      </div>
    </div>
  );
}
