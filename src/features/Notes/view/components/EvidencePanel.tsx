"use client";

import { useEffect } from "react";
import type { IconType } from "react-icons";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { ConfidenceTag } from "@/lib/types/notes.types";
import { Badge } from "@/shared/components/Badge/Badge";
import { Button } from "@/shared/components/Button/Button";
import { CopyButton } from "@/shared/components/CopyButton/CopyButton";

export interface SelectedEvidenceItem {
  readonly title: string;
  readonly tag: ConfidenceTag;
  readonly fileRef?: string;
  readonly lineStart?: number;
  readonly lineEnd?: number;
  readonly snippet?: string;
  readonly summary?: string;
}

export interface EvidencePanelProps {
  evidence: SelectedEvidenceItem | null;
  repoFullName: string;
  commitSha?: string;
  branch?: string;
  foundInCodeLabel: string;
  inferredLabel: string;
  CloseIcon: IconType;
  ExternalLinkIcon: IconType;
  CodeIcon: IconType;
  onClose: () => void;
}

const SAFE_REPO_NAME_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

const buildGitHubPermalink = (
  repoFullName: string,
  fileRef: string,
  refName: string,
  lineStart?: number,
  lineEnd?: number,
): string | null => {
  if (!SAFE_REPO_NAME_PATTERN.test(repoFullName)) {
    return null;
  }
  const cleanPath = fileRef.replace(/^\/+/, "");
  if (
    !cleanPath ||
    cleanPath.includes("..") ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(cleanPath)
  ) {
    return null;
  }
  const encodedPath = cleanPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const lineHash = lineStart
    ? lineEnd && lineEnd > lineStart
      ? `#L${lineStart}-L${lineEnd}`
      : `#L${lineStart}`
    : "";
  return `https://github.com/${repoFullName}/blob/${encodeURIComponent(refName)}/${encodedPath}${lineHash}`;
};

export function EvidencePanel({
  evidence,
  repoFullName,
  commitSha,
  branch = "main",
  foundInCodeLabel,
  inferredLabel,
  CloseIcon,
  ExternalLinkIcon,
  CodeIcon,
  onClose,
}: EvidencePanelProps) {
  useEffect(() => {
    if (!evidence) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [evidence, onClose]);

  if (!evidence) {
    return null;
  }

  const refName = commitSha || branch;
  const permalink =
    evidence.fileRef && repoFullName
      ? buildGitHubPermalink(
          repoFullName,
          evidence.fileRef,
          refName,
          evidence.lineStart,
          evidence.lineEnd,
        )
      : null;

  const lineLabel = evidence.lineStart
    ? evidence.lineEnd && evidence.lineEnd > evidence.lineStart
      ? `L${evidence.lineStart}–L${evidence.lineEnd}`
      : `L${evidence.lineStart}`
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={NOTES_CONSTANTS.EVIDENCE_PANEL.DIALOG_ARIA_LABEL}
      data-lenis-prevent
      className="fixed inset-0 z-[95] flex items-end justify-end bg-foreground/40 sm:items-stretch dark:bg-black/65"
      onClick={onClose}
    >
      <div
        data-lenis-prevent
        onClick={(event) => event.stopPropagation()}
        className="max-h-[70svh] w-full overflow-y-auto rounded-t-xl border-t border-line bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:h-full sm:max-h-none sm:w-[420px] sm:max-w-[420px] sm:rounded-none sm:border-l sm:border-t-0"
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-tertiary">
                {NOTES_CONSTANTS.EVIDENCE_PANEL.EYEBROW}
              </p>
              <h3 className="mt-1 text-base font-semibold text-foreground [overflow-wrap:anywhere]">
                {evidence.title}
              </h3>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label={NOTES_CONSTANTS.EVIDENCE_PANEL.CLOSE_ARIA_LABEL}
              className="shrink-0 text-tertiary hover:text-foreground"
            >
              <CloseIcon aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone={evidence.tag === "found_in_code" ? "success" : "warning"}
              withDot
            >
              {evidence.tag === "found_in_code"
                ? foundInCodeLabel
                : inferredLabel}
            </Badge>
            {lineLabel && (
              <span className="font-mono text-xs text-tertiary">
                {lineLabel}
              </span>
            )}
          </div>

          {evidence.fileRef && (
            <div className="flex items-center justify-between gap-2 rounded-md border border-line bg-background px-3 py-2 font-mono text-xs text-primary">
              <span className="flex min-w-0 items-center gap-2">
                <CodeIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span className="[overflow-wrap:anywhere]">
                  {evidence.fileRef}
                </span>
              </span>
              <CopyButton
                text={evidence.fileRef}
                label={NOTES_CONSTANTS.EVIDENCE_PANEL.COPY_PATH_LABEL}
                copiedLabel={NOTES_CONSTANTS.EVIDENCE_PANEL.COPIED_LABEL}
                size="sm"
                className="shrink-0"
              />
            </div>
          )}

          {evidence.summary && (
            <p className="text-sm leading-relaxed text-foreground/90">
              {evidence.summary}
            </p>
          )}

          {evidence.snippet && (
            <div
              data-lenis-prevent
              className="overflow-hidden rounded-md border border-line bg-[#14201A] dark:bg-[#0B120F]"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
                <span className="font-mono text-xs text-[#E8EEEA]/75">
                  {NOTES_CONSTANTS.EVIDENCE_PANEL.SNIPPET_HEADING}
                </span>
                <CopyButton
                  text={evidence.snippet}
                  label={NOTES_CONSTANTS.EVIDENCE_PANEL.COPY_SNIPPET_LABEL}
                  copiedLabel={NOTES_CONSTANTS.EVIDENCE_PANEL.COPIED_LABEL}
                  size="sm"
                  className="min-h-[32px] border-white/15 bg-white/5 text-xs text-[#E8EEEA] hover:bg-white/10"
                />
              </div>
              <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed text-[#E8EEEA]">
                <code>{evidence.snippet}</code>
              </pre>
            </div>
          )}

          {permalink && (
            <a
              href={permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-line bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>{NOTES_CONSTANTS.EVIDENCE_PANEL.VIEW_ON_GITHUB_LABEL}</span>
              <ExternalLinkIcon aria-hidden="true" className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
