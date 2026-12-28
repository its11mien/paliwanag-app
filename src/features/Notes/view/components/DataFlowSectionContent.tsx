import type { DataFlowGraph, NoteItem } from "@/lib/types/notes.types";
import { DataFlowDiagram } from "@/shared/components/DataFlowDiagram/DataFlowDiagram";
import type { DataFlowDiagramLabels } from "@/shared/components/DataFlowDiagram/DataFlowDiagram";

export interface DataFlowSectionContentProps {
  items: readonly NoteItem[];
  dataFlow?: DataFlowGraph;
  labels?: DataFlowDiagramLabels;
}

export function DataFlowSectionContent({
  items,
  dataFlow,
  labels,
}: DataFlowSectionContentProps) {
  return (
    <DataFlowDiagram
      nodes={dataFlow?.nodes}
      edges={dataFlow?.edges}
      fallbackItems={items}
      labels={labels}
    />
  );
}
