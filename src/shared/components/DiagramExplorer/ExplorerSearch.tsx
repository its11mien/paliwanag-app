"use client";

import { useMemo, useState } from "react";
import { Button } from "@/shared/components/Button/Button";
import { Input } from "@/shared/components/Input/Input";
import { EXPLORER_COPY, EXPLORER_ICONS } from "./explorer.constants";
import type { ExplorerNode } from "./explorer.types";

export interface ExplorerSearchProps {
  isOpen: boolean;
  nodes: readonly ExplorerNode[];
  onSelect: (nodeId: string) => void;
  onClose: () => void;
}

export function ExplorerSearch({
  isOpen,
  nodes,
  onSelect,
  onClose,
}: ExplorerSearchProps) {
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return nodes;
    return nodes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        (n.subtitle?.toLowerCase().includes(q) ?? false) ||
        (n.filePath?.toLowerCase().includes(q) ?? false) ||
        (n.roleTag?.toLowerCase().includes(q) ?? false),
    );
  }, [nodes, query]);

  if (!isOpen) {
    return null;
  }

  const CloseIcon = EXPLORER_ICONS.CLOSE;

  return (
    <div
      role="dialog"
      aria-label="Search diagram nodes"
      className="absolute inset-x-3 top-3 z-40 mx-auto max-w-md rounded-lg border border-line bg-surface p-3 shadow-lg"
    >
      <div className="flex items-center gap-2">
        <Input
          autoFocus
          type="text"
          size="md"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={EXPLORER_COPY.SEARCH_PLACEHOLDER}
          aria-label={EXPLORER_COPY.SEARCH_LABEL}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              onClose();
            } else if (e.key === "Enter" && matches[0]) {
              e.preventDefault();
              onSelect(matches[0].id);
            }
          }}
        />
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close search"
        >
          <CloseIcon className="h-4 w-4" />
        </Button>
      </div>

      <ul className="mt-2 max-h-56 divide-y divide-line overflow-y-auto">
        {matches.length === 0 ? (
          <li className="px-2 py-3 text-center text-xs text-text-3">
            {EXPLORER_COPY.SEARCH_EMPTY}
          </li>
        ) : (
          matches.map((node) => (
            <li key={node.id}>
              <button
                type="button"
                onClick={() => onSelect(node.id)}
                className="flex w-full items-center justify-between gap-2 px-2 py-2 text-left text-xs hover:bg-surface-2 cursor-pointer"
              >
                <span className="truncate font-medium text-text-1">
                  {node.stepNumber !== undefined
                    ? `${node.stepNumber}. ${node.title}`
                    : node.title}
                </span>
                {node.subtitle && (
                  <span className="truncate font-mono text-text-3">
                    {node.subtitle}
                  </span>
                )}
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
