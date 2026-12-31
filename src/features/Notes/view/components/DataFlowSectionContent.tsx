"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { SelectedEvidenceItem } from "@/features/Notes/view/components/EvidencePanel";
import { buildFileMap } from "@/lib/github/fileMap.github";
import type { DataFlowGraph, NoteItem } from "@/lib/types/notes.types";
import type { RepoFile } from "@/lib/types/repo.types";
import { Button } from "@/shared/components/Button/Button";
import type { DataFlowDiagramLabels } from "@/shared/components/DataFlowDiagram/DataFlowDiagram";
import { DataFlowFallbackFlow } from "@/shared/components/DataFlowDiagram/DataFlowFallbackFlow";
import { sortDataFlowNodesTopologically } from "@/shared/components/DataFlowDiagram/dataFlowLayout.utils";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";
import { cn } from "@/shared/utils/cn.utils";

const LazyDataFlowDiagram = dynamic(
  () =>
    import("@/shared/components/DataFlowDiagram/DataFlowDiagram").then(
      (mod) => mod.DataFlowDiagram,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        aria-label="Loading data flow diagram"
        className="h-[380px] w-full animate-pulse rounded-lg border border-line bg-surface-page lg:h-[480px]"
      />
    ),
  },
);

const LazyFileMapDiagram = dynamic(
  () =>
    import("@/shared/components/DataFlowDiagram/FileMapDiagram").then(
      (mod) => mod.FileMapDiagram,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        aria-label="Loading file map diagram"
        className="h-[380px] w-full animate-pulse rounded-lg border border-line bg-surface-page lg:h-[460px]"
      />
    ),
  },
);

export interface DataFlowSectionContentProps {
  items: readonly NoteItem[];
  dataFlow?: DataFlowGraph;
  repoFiles?: readonly RepoFile[];
  labels?: DataFlowDiagramLabels;
  onSelectEvidence?: (item: SelectedEvidenceItem) => void;
}

export function DataFlowSectionContent({
  items,
  dataFlow,
  repoFiles = [],
  labels,
  onSelectEvidence,
}: DataFlowSectionContentProps) {
  const [activeTab, setActiveTab] = useState<"request_flow" | "file_map">(
    "request_flow",
  );
  const [narrationOpen, setNarrationOpen] = useState(false);

  const fileMap = useMemo(() => buildFileMap(repoFiles), [repoFiles]);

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
      {/* Tabs swap the card's whole body; File Map tab hidden for unsupported languages */}
      {fileMap && (
        <div
          role="tablist"
          aria-label="Diagram view"
          className="inline-flex rounded-lg border border-line bg-surface-page p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "request_flow"}
            onClick={() => setActiveTab("request_flow")}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              activeTab === "request_flow"
                ? "bg-surface-2 text-text-1 shadow-xs"
                : "text-text-3 hover:text-text-1",
            )}
          >
            {NOTES_CONSTANTS.DATA_FLOW.REQUEST_FLOW_TAB}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "file_map"}
            onClick={() => setActiveTab("file_map")}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              activeTab === "file_map"
                ? "bg-surface-2 text-text-1 shadow-xs"
                : "text-text-3 hover:text-text-1",
            )}
          >
            {NOTES_CONSTANTS.DATA_FLOW.FILE_MAP_TAB}
          </button>
        </div>
      )}

      {activeTab === "file_map" && fileMap ? (
        <LazyFileMapDiagram
          fileMap={fileMap}
          onSelectFile={(filePath) => {
            const matched = repoFiles.find((f) => f.path === filePath);
            onSelectEvidence?.({
              title: filePath,
              tag: "found_in_code",
              fileRef: filePath,
              summary: matched?.signalReason,
              snippet: matched?.content?.slice(0, 600),
            });
          }}
        />
      ) : (
        <div className="space-y-5">
          {/* Desktop/tablet interactive React Flow diagram */}
          <div className="hidden md:block">
            <LazyDataFlowDiagram
              graph={dataFlow}
              nodes={dataFlow?.nodes}
              edges={dataFlow?.edges}
              fallbackItems={items}
              labels={labels}
            />
          </div>

          {/* Mobile clean vertical flow */}
          <div className="md:hidden">
            <DataFlowFallbackFlow items={items} />
          </div>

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
                      <li
                        key={node.id}
                        className="flex items-start gap-3 py-3"
                      >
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
      )}
    </div>
  );
}
