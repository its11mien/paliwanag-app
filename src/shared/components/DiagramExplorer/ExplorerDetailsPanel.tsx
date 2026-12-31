"use client";

import { memo } from "react";
import { Button } from "@/shared/components/Button/Button";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";
import { SemanticCallout } from "@/shared/components/SemanticCallout/SemanticCallout";
import { SemanticMarker } from "@/shared/components/SemanticMarker/SemanticMarker";
import { cn } from "@/shared/utils/cn.utils";
import { EXPLORER_COPY, EXPLORER_ICONS } from "./explorer.constants";
import { EXPLORER_STYLES } from "./explorer.styles";
import { useExplorerStoreState } from "./explorerStore";
import type { ExplorerInteractionStore } from "./explorerStore";
import type {
  ExplorerCrossLink,
  ExplorerNodeDetail,
} from "./explorer.types";

export interface ExplorerDetailsPanelProps {
  nodeDetails: Readonly<Record<string, ExplorerNodeDetail>>;
  store: ExplorerInteractionStore;
  onClose: () => void;
  onCrossLink: (link: ExplorerCrossLink) => void;
  onSelectNode: (nodeId: string) => void;
}

function ExplorerDetailsPanelInner({
  nodeDetails,
  store,
  onClose,
  onCrossLink,
  onSelectNode,
}: ExplorerDetailsPanelProps) {
  const snap = useExplorerStoreState(store);
  const detail = snap.selectedNodeId ? nodeDetails[snap.selectedNodeId] : null;

  if (!detail) {
    return null;
  }

  const CloseIcon = EXPLORER_ICONS.CLOSE;
  const CheckIcon = EXPLORER_ICONS.CHECK;
  const AlertIcon = EXPLORER_ICONS.ALERT;
  const ArrowRightIcon = EXPLORER_ICONS.ARROW_RIGHT;
  const ExternalLinkIcon = EXPLORER_ICONS.EXTERNAL_LINK;
  const CodeIcon = EXPLORER_ICONS.CODE;

  const isFound = detail.tag !== "inferred";

  return (
    <aside
      data-lenis-prevent
      aria-label={`Details for ${detail.title}`}
      className={cn(
        "hidden md:flex",
        EXPLORER_STYLES.DETAILS_DESKTOP_OVERLAY,
        "max-md:flex max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:right-auto max-md:w-full max-md:max-w-none max-md:max-h-[45dvh] max-md:rounded-b-none max-md:rounded-t-xl",
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-serif text-base font-medium text-text-1">
              {detail.title}
            </h3>
            <SemanticMarker
              kind={isFound ? "found_in_code" : "inferred"}
              label={
                isFound ? EXPLORER_COPY.FOUND_IN_CODE : EXPLORER_COPY.INFERRED
              }
              Icon={isFound ? CheckIcon : AlertIcon}
            />
          </div>
          {detail.fileRef && (
            <p className="truncate font-mono text-xs text-text-3">
              {detail.fileRef}
            </p>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label={EXPLORER_COPY.DETAILS_CLOSE}
          className="shrink-0 text-text-3 hover:text-text-1"
        >
          <CloseIcon className="h-4 w-4" />
        </Button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3.5 text-sm">
        {snap.pathTraceNodeIds.length > 1 && (
          <div className="space-y-1.5 rounded-md border border-sem-blue-border bg-sem-blue-bg/50 p-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-sem-blue-text">
              {EXPLORER_COPY.DETAILS_PATH_TRACE} ({snap.pathTraceNodeIds.length - 1} hops)
            </p>
            <ol className="flex flex-wrap items-center gap-1 text-xs text-text-1">
              {snap.pathTraceNodeIds.map((hopId, idx) => {
                const hopTitle = nodeDetails[hopId]?.title ?? hopId;
                return (
                  <li key={hopId} className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectNode(hopId)}
                      className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-xs hover:border-text-2 cursor-pointer"
                    >
                      {hopTitle}
                    </button>
                    {idx < snap.pathTraceNodeIds.length - 1 && (
                      <ArrowRightIcon
                        aria-hidden="true"
                        className="h-3 w-3 text-text-3"
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        <div className="space-y-1.5">
          <p className="font-mono text-xs font-semibold uppercase tracking-wide text-text-3">
            {EXPLORER_COPY.DETAILS_WHAT_HAPPENS}
          </p>
          <p className="leading-relaxed text-text-1">
            <InlineCodeText text={detail.explanation || detail.summary} />
          </p>
        </div>

        {detail.interviewTakeaway && (
          <SemanticCallout
            tone="context"
            label={EXPLORER_COPY.DETAILS_TAKEAWAY}
            Icon={EXPLORER_ICONS.HELP}
            tinted
          >
            <InlineCodeText text={detail.interviewTakeaway} />
          </SemanticCallout>
        )}

        {detail.whyReadFirst && (
          <SemanticCallout
            tone="say"
            label={EXPLORER_COPY.DETAILS_WHY_READ_FIRST}
            Icon={CheckIcon}
            tinted
          >
            <InlineCodeText text={detail.whyReadFirst} />
          </SemanticCallout>
        )}

        {detail.crossLinks && detail.crossLinks.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {detail.crossLinks.map((link) => (
              <Button
                key={`${link.targetAdapter}:${link.targetNodeId}`}
                variant="outline"
                size="sm"
                rightIcon={<ArrowRightIcon className="h-3.5 w-3.5" />}
                onClick={() => onCrossLink(link)}
              >
                {link.label}
              </Button>
            ))}
          </div>
        )}

        {detail.exportsList && detail.exportsList.length > 0 && (
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-text-3">
              {EXPLORER_COPY.DETAILS_EXPORTS}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {detail.exportsList.map((exp) => (
                <code
                  key={exp}
                  className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-text-1"
                >
                  {exp}
                </code>
              ))}
            </div>
          </div>
        )}

        {detail.importsList && detail.importsList.length > 0 && (
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-text-3">
              {EXPLORER_COPY.DETAILS_IMPORTS} ({detail.importsList.length})
            </p>
            <ul className="space-y-1 font-mono text-xs text-text-2">
              {detail.importsList.map((imp) => (
                <li key={imp}>
                  <button
                    type="button"
                    onClick={() => onSelectNode(imp)}
                    className="truncate underline-offset-4 hover:text-text-1 hover:underline cursor-pointer"
                  >
                    {imp}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {detail.importedByList && detail.importedByList.length > 0 && (
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-text-3">
              {EXPLORER_COPY.DETAILS_IMPORTED_BY} ({detail.importedByList.length})
            </p>
            <ul className="space-y-1 font-mono text-xs text-text-2">
              {detail.importedByList.map((imp) => (
                <li key={imp}>
                  <button
                    type="button"
                    onClick={() => onSelectNode(imp)}
                    className="truncate underline-offset-4 hover:text-text-1 hover:underline cursor-pointer"
                  >
                    {imp}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {detail.codeSnippet && (
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-text-3">
              <CodeIcon aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{EXPLORER_COPY.DETAILS_CODE_SNIPPET}</span>
            </p>
            <pre className="max-h-48 overflow-auto rounded-md border border-line bg-surface-page p-3 font-mono text-xs leading-relaxed text-text-1">
              <code>{detail.codeSnippet}</code>
            </pre>
          </div>
        )}

        {detail.githubUrl && (
          <div className="pt-1">
            <a
              href={detail.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-line bg-surface-2 px-3 text-xs font-medium text-text-1 transition-colors hover:border-text-2"
            >
              <span>{EXPLORER_COPY.DETAILS_OPEN_GITHUB}</span>
              <ExternalLinkIcon aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </div>
    </aside>
  );
}

export const ExplorerDetailsPanel = memo(ExplorerDetailsPanelInner);
