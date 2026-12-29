"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { SelectedEvidenceItem } from "@/features/Notes/view/components/EvidencePanel";
import type { DataFlowGraph, NoteItem } from "@/lib/types/notes.types";
import type { DataFlowDiagramLabels } from "@/shared/components/DataFlowDiagram/DataFlowDiagram";
import { DataFlowFallbackFlow } from "@/shared/components/DataFlowDiagram/DataFlowFallbackFlow";
import { sortDataFlowNodesTopologically } from "@/shared/components/DataFlowDiagram/dataFlowLayout.utils";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";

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
        className="h-[380px] w-full animate-pulse rounded-lg border border-line bg-background lg:h-[480px]"
      />
    ),
  },
);

export interface DataFlowSectionContentProps {
  items: readonly NoteItem[];
  dataFlow?: DataFlowGraph;
  labels?: DataFlowDiagramLabels;
  onSelectEvidence?: (item: SelectedEvidenceItem) => void;
}

export function DataFlowSectionContent({
  items,
  dataFlow,
  labels,
  onSelectEvidence,
}: DataFlowSectionContentProps) {
  const orderedNodes = useMemo(
    () =>
      dataFlow?.nodes?.length
        ? sortDataFlowNodesTopologically(dataFlow.nodes, dataFlow.edges ?? [])
        : [],
    [dataFlow],
  );

  return (
    <div className="space-y-6">
      {/* Desktop/tablet interactive React Flow diagram (no data-lenis-prevent so page scrolls normally) */}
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

      {/* Numbered narration ("Follow one request") in topological execution order */}
      {orderedNodes.length > 0 && (
        <div className="space-y-3 border-t border-line pt-5">
          <h3 className="text-xs font-medium uppercase tracking-wider text-tertiary">
            {NOTES_CONSTANTS.SECTIONS.DATA_FLOW_NARRATION_HEADING}
          </h3>
          <ol className="divide-y divide-line">
            {orderedNodes.map((node, index) => (
              <li key={node.id} className="flex items-start gap-3 py-3">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-background font-mono text-xs font-semibold text-primary">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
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
                        className="font-mono text-xs text-primary underline-offset-4 hover:underline cursor-pointer"
                      >
                        {node.fileRef}
                      </button>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-tertiary">
                    <InlineCodeText text={node.summary} />
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
