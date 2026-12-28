"use client";

import { FiArrowDown, FiFileText, FiGitCommit } from "react-icons/fi";
import type { NoteItem } from "@/lib/types/notes.types";
import { DATA_FLOW_DIAGRAM_STYLES } from "./dataFlowDiagram.styles";
import { stripLeadingStepPrefix } from "./dataFlowDiagram.utils";

export interface DataFlowFallbackFlowProps {
  items: readonly NoteItem[];
}

export function DataFlowFallbackFlow({ items }: DataFlowFallbackFlowProps) {
  return (
    <ol
      aria-label="Data flow steps"
      className={DATA_FLOW_DIAGRAM_STYLES.FALLBACK_LIST}
    >
      {items.map((item, index) => (
        <li key={item.title} className="flex flex-col">
          <div className={DATA_FLOW_DIAGRAM_STYLES.FALLBACK_CARD}>
            <div className="flex items-start gap-3">
              <span className={DATA_FLOW_DIAGRAM_STYLES.NODE_ICON_WRAP}>
                <FiGitCommit aria-hidden="true" className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                  {stripLeadingStepPrefix(item.title)}
                </h3>
                <p className="text-xs leading-relaxed text-tertiary sm:text-sm dark:text-foreground/75">
                  {item.detail}
                </p>
                {item.fileRef && (
                  <p className="pt-1">
                    <span className={DATA_FLOW_DIAGRAM_STYLES.DETAIL_FILE_PILL}>
                      <FiFileText aria-hidden="true" className="h-3 w-3" />
                      {item.fileRef}
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {index < items.length - 1 && (
            <div
              aria-hidden="true"
              className={DATA_FLOW_DIAGRAM_STYLES.FALLBACK_CONNECTOR}
            >
              <span className={DATA_FLOW_DIAGRAM_STYLES.FALLBACK_LINE} />
              <FiArrowDown className="-mt-1 h-3.5 w-3.5" />
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
