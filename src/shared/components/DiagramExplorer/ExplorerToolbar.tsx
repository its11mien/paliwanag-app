"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/shared/components/Button/Button";
import { cn } from "@/shared/utils/cn.utils";
import { EXPLORER_COPY, EXPLORER_ICONS } from "./explorer.constants";
import { EXPLORER_STYLES } from "./explorer.styles";
import { useExplorerStoreState } from "./explorerStore";
import type { ExplorerInteractionStore } from "./explorerStore";
import type {
  ExplorerAdapterId,
  ExplorerFileGroupBy,
  ExplorerModes,
  ExplorerReadingLevel,
  ExplorerViewOptions,
} from "./explorer.types";

export interface ExplorerToolbarProps {
  activeAdapterId: ExplorerAdapterId;
  hasFileMap: boolean;
  modes: ExplorerModes;
  options: ExplorerViewOptions;
  store: ExplorerInteractionStore;
  visitedCount: number;
  totalNodeCount: number;
  copiedMermaid: boolean;
  isFullView: boolean;
  isViewportLocked: boolean;
  onSelectAdapter: (id: ExplorerAdapterId) => void;
  onReadingLevelChange: (level: ExplorerReadingLevel) => void;
  onToggleFailurePaths: () => void;
  onGroupByChange: (groupBy: ExplorerFileGroupBy) => void;
  onToggleMostImported: () => void;
  onToggleFileMapListView: () => void;
  onToggleFocusMode: () => void;
  onToggleRecallMode: () => void;
  onOpenSearch: () => void;
  onCopyMermaid: () => void;
  onResetView: () => void;
  onToggleViewportLock: () => void;
  onOpenKeyboardHelp: () => void;
  onOpenFullView?: () => void;
  onCloseFullView?: () => void;
}

export function ExplorerToolbar({
  activeAdapterId,
  hasFileMap,
  modes,
  options,
  store,
  visitedCount,
  totalNodeCount,
  copiedMermaid,
  isFullView,
  isViewportLocked,
  onSelectAdapter,
  onReadingLevelChange,
  onToggleFailurePaths,
  onGroupByChange,
  onToggleMostImported,
  onToggleFileMapListView,
  onToggleFocusMode,
  onToggleRecallMode,
  onOpenSearch,
  onCopyMermaid,
  onResetView,
  onToggleViewportLock,
  onOpenKeyboardHelp,
  onOpenFullView,
  onCloseFullView,
}: ExplorerToolbarProps) {
  const snap = useExplorerStoreState(store);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!viewMenuOpen) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setViewMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [viewMenuOpen]);

  const SearchIcon = EXPLORER_ICONS.SEARCH;
  const CopyIcon = EXPLORER_ICONS.COPY;
  const CheckIcon = EXPLORER_ICONS.CHECK;
  const MaximizeIcon = EXPLORER_ICONS.MAXIMIZE;
  const CloseIcon = EXPLORER_ICONS.CLOSE;
  const SlidersIcon = EXPLORER_ICONS.SLIDERS;
  const HelpIcon = EXPLORER_ICONS.HELP;
  const LockIcon = isViewportLocked ? EXPLORER_ICONS.LOCK : EXPLORER_ICONS.UNLOCK;

  return (
    <div className={EXPLORER_STYLES.TOOLBAR}>
      {/* Left: Segmented switcher + Reading level + View menu */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="tablist"
          aria-label={EXPLORER_COPY.TABS_ARIA_LABEL}
          className={EXPLORER_STYLES.SEGMENTED_GROUP}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeAdapterId === "request_flow"}
            onClick={() => onSelectAdapter("request_flow")}
            className={cn(
              EXPLORER_STYLES.SEGMENTED_ITEM,
              activeAdapterId === "request_flow"
                ? EXPLORER_STYLES.SEGMENTED_ACTIVE
                : EXPLORER_STYLES.SEGMENTED_INACTIVE,
            )}
          >
            {EXPLORER_COPY.REQUEST_FLOW_TAB}
          </button>
          {hasFileMap && (
            <button
              type="button"
              role="tab"
              aria-selected={activeAdapterId === "file_map"}
              onClick={() => onSelectAdapter("file_map")}
              className={cn(
                EXPLORER_STYLES.SEGMENTED_ITEM,
                activeAdapterId === "file_map"
                  ? EXPLORER_STYLES.SEGMENTED_ACTIVE
                  : EXPLORER_STYLES.SEGMENTED_INACTIVE,
              )}
            >
              {EXPLORER_COPY.FILE_MAP_TAB}
            </button>
          )}
        </div>

        {modes.supportsReadingLevel && (
          <div
            role="group"
            aria-label="Reading level"
            className={EXPLORER_STYLES.SEGMENTED_GROUP}
          >
            <button
              type="button"
              aria-pressed={options.readingLevel === "simple"}
              onClick={() => onReadingLevelChange("simple")}
              className={cn(
                EXPLORER_STYLES.SEGMENTED_ITEM,
                options.readingLevel === "simple"
                  ? EXPLORER_STYLES.SEGMENTED_ACTIVE
                  : EXPLORER_STYLES.SEGMENTED_INACTIVE,
              )}
            >
              {EXPLORER_COPY.READING_LEVEL_SIMPLE}
            </button>
            <button
              type="button"
              aria-pressed={options.readingLevel === "technical"}
              onClick={() => onReadingLevelChange("technical")}
              className={cn(
                EXPLORER_STYLES.SEGMENTED_ITEM,
                options.readingLevel === "technical"
                  ? EXPLORER_STYLES.SEGMENTED_ACTIVE
                  : EXPLORER_STYLES.SEGMENTED_INACTIVE,
              )}
            >
              {EXPLORER_COPY.READING_LEVEL_TECHNICAL}
            </button>
          </div>
        )}

        {/* Consolidated View menu */}
        <div ref={menuRef} className="relative">
          <Button
            variant="outline"
            size="xs"
            leftIcon={<SlidersIcon className="h-3.5 w-3.5" />}
            aria-expanded={viewMenuOpen}
            aria-haspopup="menu"
            onClick={() => setViewMenuOpen((prev) => !prev)}
          >
            {EXPLORER_COPY.VIEW_MENU_LABEL}
          </Button>

          {viewMenuOpen && (
            <div
              role="menu"
              aria-label="Diagram view options"
              className="absolute left-0 top-full z-40 mt-1.5 w-56 rounded-lg border border-line bg-surface p-1.5 shadow-lg"
            >
              {modes.supportsFailurePaths && (
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={options.showFailurePaths}
                  onClick={onToggleFailurePaths}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-text-1 hover:bg-surface-2 cursor-pointer"
                >
                  <span>{EXPLORER_COPY.VIEW_FAILURE_PATHS}</span>
                  {options.showFailurePaths && (
                    <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                  )}
                </button>
              )}

              {modes.supportsGroupBy && (
                <>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={options.groupBy === "folder"}
                    onClick={() => onGroupByChange("folder")}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-text-1 hover:bg-surface-2 cursor-pointer"
                  >
                    <span>{EXPLORER_COPY.VIEW_GROUP_BY_FOLDER}</span>
                    {options.groupBy === "folder" && (
                      <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                    )}
                  </button>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={options.groupBy === "layer"}
                    onClick={() => onGroupByChange("layer")}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-text-1 hover:bg-surface-2 cursor-pointer"
                  >
                    <span>{EXPLORER_COPY.VIEW_GROUP_BY_LAYER}</span>
                    {options.groupBy === "layer" && (
                      <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                    )}
                  </button>
                </>
              )}

              {modes.supportsMostImported && (
                <>
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={options.mostImportedLens}
                    onClick={onToggleMostImported}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-text-1 hover:bg-surface-2 cursor-pointer"
                  >
                    <span>{EXPLORER_COPY.VIEW_MOST_IMPORTED}</span>
                    {options.mostImportedLens && (
                      <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                    )}
                  </button>
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={Boolean(options.fileMapListView)}
                    onClick={onToggleFileMapListView}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-text-1 hover:bg-surface-2 cursor-pointer"
                  >
                    <span>{EXPLORER_COPY.VIEW_LIST_MODE}</span>
                    {options.fileMapListView && (
                      <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                    )}
                  </button>
                </>
              )}

              <div className="my-1 border-t border-line" />

              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={snap.focusMode}
                onClick={onToggleFocusMode}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-text-1 hover:bg-surface-2 cursor-pointer"
              >
                <span>{EXPLORER_COPY.VIEW_FOCUS_MODE}</span>
                {snap.focusMode && (
                  <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                )}
              </button>

              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={snap.recallMode}
                onClick={() => {
                  onToggleRecallMode();
                  setViewMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-text-1 hover:bg-surface-2 cursor-pointer"
              >
                <span>{EXPLORER_COPY.VIEW_RECALL_MODE}</span>
                {snap.recallMode && (
                  <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                )}
              </button>
            </div>
          )}
        </div>

        {totalNodeCount > 0 && (
          <span className="hidden font-mono text-xs text-text-3 xl:inline">
            {EXPLORER_COPY.EXPLORED_FORMAT(visitedCount, totalNodeCount)}
          </span>
        )}
      </div>

      {/* Right: Parity toolbar actions (identical across both adapters) */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant="outline"
          size="xs"
          leftIcon={<SearchIcon className="h-3.5 w-3.5" />}
          onClick={onOpenSearch}
          aria-label={EXPLORER_COPY.SEARCH_LABEL}
        >
          <span className="hidden sm:inline">{EXPLORER_COPY.SEARCH_LABEL}</span>
        </Button>

        <Button
          variant="outline"
          size="xs"
          leftIcon={
            copiedMermaid ? (
              <CheckIcon className="h-3.5 w-3.5" />
            ) : (
              <CopyIcon className="h-3.5 w-3.5" />
            )
          }
          onClick={onCopyMermaid}
          aria-label={EXPLORER_COPY.COPY_MERMAID}
        >
          <span className="hidden md:inline">
            {copiedMermaid
              ? EXPLORER_COPY.COPIED_MERMAID
              : EXPLORER_COPY.COPY_MERMAID}
          </span>
        </Button>

        <Button
          variant="outline"
          size="xs"
          leftIcon={<MaximizeIcon className="h-3.5 w-3.5" />}
          onClick={onResetView}
          aria-label={EXPLORER_COPY.RESET_VIEW}
        >
          <span className="hidden sm:inline">{EXPLORER_COPY.RESET_VIEW}</span>
        </Button>

        <Button
          variant="outline"
          size="xs"
          leftIcon={<LockIcon className="h-3.5 w-3.5" />}
          onClick={onToggleViewportLock}
          aria-pressed={isViewportLocked}
          aria-label={isViewportLocked ? "Unlock pan and zoom" : "Lock pan and zoom"}
          title={isViewportLocked ? "Unlock pan and zoom" : "Lock pan and zoom"}
        >
          <span className="sr-only">
            {isViewportLocked ? "Unlock" : "Lock"}
          </span>
        </Button>

        <Button
          variant="outline"
          size="xs"
          leftIcon={<HelpIcon className="h-3.5 w-3.5" />}
          onClick={onOpenKeyboardHelp}
          aria-label={EXPLORER_COPY.KEYBOARD_HELP_LABEL}
          title="Keyboard shortcuts (?)"
        >
          <span className="sr-only">{EXPLORER_COPY.KEYBOARD_HELP_LABEL}</span>
        </Button>

        {isFullView ? (
          <Button
            variant="outline"
            size="xs"
            leftIcon={<CloseIcon className="h-3.5 w-3.5" />}
            onClick={onCloseFullView}
            aria-label={EXPLORER_COPY.CLOSE_FULL_VIEW}
          >
            {EXPLORER_COPY.CLOSE_FULL_VIEW}
          </Button>
        ) : (
          onOpenFullView && (
            <Button
              variant="primary"
              size="xs"
              onClick={onOpenFullView}
              aria-label={EXPLORER_COPY.OPEN_FULL_VIEW}
            >
              {EXPLORER_COPY.OPEN_FULL_VIEW}
            </Button>
          )
        )}
      </div>
    </div>
  );
}
