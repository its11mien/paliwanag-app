"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { SelectedEvidenceItem } from "@/features/Notes/view/components/EvidencePanel";
import type {
  DataFlowGraph,
  NoteItem,
  ReadFirstEntry,
} from "@/lib/types/notes.types";
import type { RepoFile } from "@/lib/types/repo.types";
import { Button } from "@/shared/components/Button/Button";
import type { DataFlowDiagramLabels } from "@/shared/components/DataFlowDiagram/DataFlowDiagram";
import { sortDataFlowNodesTopologically } from "@/shared/components/DataFlowDiagram/dataFlowLayout.utils";
import type { ExplorerInputData } from "@/shared/components/DiagramExplorer/explorer.types";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";

const LazyExplorerShell = dynamic(
  () =>
    import("@/shared/components/DiagramExplorer/ExplorerShell").then(
      (mod) => mod.ExplorerShell,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        aria-label="Loading diagram explorer"
        className="h-[380px] w-full animate-pulse rounded-lg border border-line bg-surface-page md:h-[480px]"
      />
    ),
  },
);

export interface DataFlowSectionContentProps {
  items: readonly NoteItem[];
  dataFlow?: DataFlowGraph;
  repoFiles?: readonly RepoFile[];
  allTreePaths?: readonly string[];
  repoKey?: string;
  repoUrl?: string;
  commitSha?: string;
  defaultBranch?: string;
  readFirst?: readonly ReadFirstEntry[];
  labels?: DataFlowDiagramLabels;
  onSelectEvidence?: (item: SelectedEvidenceItem) => void;
}

export function DataFlowSectionContent({
  items,
  dataFlow,
  repoFiles = [],
  allTreePaths,
  repoKey = "default-repo",
  repoUrl,
  commitSha,
  defaultBranch,
  readFirst,
  onSelectEvidence,
}: DataFlowSectionContentProps) {
  const [narrationOpen, setNarrationOpen] = useState(false);

  const explorerInput = useMemo<ExplorerInputData>(
    () => ({
      repoKey: `${repoKey}::${commitSha ?? "head"}`,
      repoUrl,
      commitSha,
      defaultBranch,
      dataFlow,
      fallbackItems: items,
      repoFiles,
      allTreePaths,
      readFirst,
    }),
    [
      repoKey,
      repoUrl,
      commitSha,
      defaultBranch,
      dataFlow,
      items,
      repoFiles,
      allTreePaths,
      readFirst,
    ],
  );

  const orderedNodes = useMemo(
    () =>
      dataFlow?.nodes?.length
        ? sortDataFlowNodesTopologically(dataFlow.nodes, dataFlow.edges ?? [])
        : [],
    [dataFlow],
  );

  const ChevronUpIcon = NOTES_CONSTANTS.ICONS.CHEVRON_UP;
  const ChevronDownIcon = NOTES_CONSTANTS.ICONS.CHEVRON_DOWN;

  return (
    <div className="space-y-5">
      <LazyExplorerShell input={explorerInput} />

      {/* Collapsed by default "Follow one request" narration */}
      {orderedNodes.length > 0 && (
        <div className="border-t border-line pt-4">
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={narrationOpen}
            onClick={() => setNarrationOpen((prev) => !prev)}
            rightIcon={
              narrationOpen ? (
                <ChevronUpIcon className="h-4 w-4" />
              ) : (
                <ChevronDownIcon className="h-4 w-4" />
              )
            }
          >
            {narrationOpen
              ? NOTES_CONSTANTS.DATA_FLOW.HIDE_NARRATION_LABEL
              : NOTES_CONSTANTS.DATA_FLOW.SHOW_NARRATION_LABEL}
          </Button>

          {narrationOpen && (
            <div className="mt-3 space-y-3">
              <h3 className="text-xs font-medium uppercase tracking-wider text-text-3">
                {NOTES_CONSTANTS.SECTIONS.DATA_FLOW_NARRATION_HEADING}
              </h3>
              <ol className="divide-y divide-line">
                {orderedNodes.map((node, index) => (
                  <li key={node.id} className="flex items-start gap-3 py-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-surface-page font-mono text-xs font-semibold text-text-2">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-text-1">
                          <InlineCodeText text={node.title} />
                        </p>
                        {node.fileRef && (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectEvidence?.({
                                title: node.title,
                                tag: node.tag ?? "found_in_code",
                                fileRef: node.fileRef,
                                snippet: node.codeSnippet,
                                summary: node.explanation,
                              })
                            }
                            className="font-mono text-xs text-text-2 underline-offset-4 hover:text-text-1 hover:underline cursor-pointer"
                          >
                            {node.fileRef}
                          </button>
                        )}
                      </div>
                      <p className="text-sm leading-relaxed text-text-2">
                        <InlineCodeText text={node.summary} />
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
