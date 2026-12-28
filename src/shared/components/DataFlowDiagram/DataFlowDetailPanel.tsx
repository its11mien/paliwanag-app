"use client";

import { FiCode, FiFileText, FiX } from "react-icons/fi";
import type { DataFlowNodeItem } from "@/lib/types/notes.types";
import { Badge } from "@/shared/components/Badge/Badge";
import { DATA_FLOW_DIAGRAM_STYLES } from "./dataFlowDiagram.styles";
import { DataFlowNodeIcon } from "./DataFlowNodeCard";

export interface DataFlowDetailPanelProps {
  node: DataFlowNodeItem;
  takeawayHeading: string;
  codeSnippetHeading: string;
  closeLabel: string;
  foundInCodeLabel: string;
  inferredLabel: string;
  onClose: () => void;
}

export function DataFlowDetailPanel({
  node,
  takeawayHeading,
  codeSnippetHeading,
  closeLabel,
  foundInCodeLabel,
  inferredLabel,
  onClose,
}: DataFlowDetailPanelProps) {
  return (
    <div
      role="region"
      aria-label={`${node.title} details`}
      className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_PANEL}
    >
      <div className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_HEADER}>
        <div className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_TITLE_ROW}>
          <span className={DATA_FLOW_DIAGRAM_STYLES.NODE_ICON_WRAP}>
            <DataFlowNodeIcon kind={node.kind} />
          </span>
          <div>
            <h3 className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_TITLE}>
              {node.title}
            </h3>
            {node.subtitle && (
              <p className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_SUBTITLE}>
                {node.subtitle}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_CLOSE_BTN}
        >
          <FiX aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      {(node.fileRef || node.tag) && (
        <div className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_META_ROW}>
          {node.fileRef && (
            <span className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_FILE_PILL}>
              <FiFileText aria-hidden="true" className="h-3 w-3" />
              {node.fileRef}
            </span>
          )}
          {node.tag && (
            <Badge
              tone={node.tag === "found_in_code" ? "success" : "warning"}
              size="sm"
            >
              {node.tag === "found_in_code" ? foundInCodeLabel : inferredLabel}
            </Badge>
          )}
        </div>
      )}

      <p className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_EXPLANATION}>
        {node.explanation}
      </p>

      {node.codeSnippet && (
        <div className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_CODE_WRAP}>
          <div className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_CODE_HEADER}>
            <span className="inline-flex items-center gap-1.5">
              <FiCode aria-hidden="true" className="h-3.5 w-3.5" />
              {codeSnippetHeading}
            </span>
            {node.codeLanguage && (
              <span className="uppercase opacity-75">{node.codeLanguage}</span>
            )}
          </div>
          <pre className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_CODE_PRE}>
            <code>{node.codeSnippet}</code>
          </pre>
        </div>
      )}

      {node.interviewTakeaway && (
        <div className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_TAKEAWAY}>
          <p className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_TAKEAWAY_LABEL}>
            {takeawayHeading}
          </p>
          <p className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_TAKEAWAY_TEXT}>
            {node.interviewTakeaway}
          </p>
        </div>
      )}
    </div>
  );
}
