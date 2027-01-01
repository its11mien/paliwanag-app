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
  copiedMermaid: boolean;
  isFullView: boolean;
  onSelectAdapter: (id: ExplorerAdapterId) => void;
  onReadingLevelChange: (level: ExplorerReadingLevel) => void;
  onToggleFailurePaths: () => void;
  onToggleLegend: () => void;
  onGroupByChange: (groupBy: ExplorerFileGroupBy) => void;
  onToggleNotScanned: () => void;
  onToggleBundleEdges: () => void;
  onToggleMostImported: () => void;
  onToggleFileMapListView: () => void;
  onToggleFocusMode: () => void;
  onToggleRecallMode: () => void;
  onOpenSearch: () => void;
  onCopyMermaid: () => void;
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
  copiedMermaid,
  isFullView,
  onSelectAdapter,
  onReadingLevelChange,
  onToggleFailurePaths,
  onToggleLegend,
  onGroupByChange,
  onToggleNotScanned,
  onToggleBundleEdges,
  onToggleMostImported,
  onToggleFileMapListView,
  onToggleFocusMode,
  onToggleRecallMode,
  onOpenSearch,
  onCopyMermaid,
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
  const ChevronDownIcon = EXPLORER_ICONS.CHEVRON_DOWN;
  const HelpIcon = EXPLORER_ICONS.HELP;

  const segItemClass = isFullView
    ? EXPLORER_STYLES.SEGMENTED_ITEM_FULL
    : EXPLORER_STYLES.SEGMENTED_ITEM;

  return (
    <div
      className={
        isFullView
          ? EXPLORER_STYLES.TOOLBAR_FULL
          : EXPLORER_STYLES.TOOLBAR_INLINE
      }
    >
      {/* Left: Control 1 (Adapter switcher) + Control 2 (Reading level) */}
      <div className="flex min-w-0 flex-nowrap items-center gap-2">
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
              segItemClass,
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
                segItemClass,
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
            className={cn(
              EXPLORER_STYLES.SEGMENTED_GROUP,
              !isFullView && "hidden @[640px]:inline-flex",
            )}
          >
            <button
              type="button"
              aria-pressed={options.readingLevel === "simple"}
              onClick={() => onReadingLevelChange("simple")}
              className={cn(
                segItemClass,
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
                segItemClass,
                options.readingLevel === "technical"
                  ? EXPLORER_STYLES.SEGMENTED_ACTIVE
                  : EXPLORER_STYLES.SEGMENTED_INACTIVE,
              )}
            >
              {EXPLORER_COPY.READING_LEVEL_TECHNICAL}
            </button>
          </div>
        )}
      </div>

      {/* Right: Control 3 (Search) + Control 4 (View menu) + Control 5 (Open full view / Close) */}
      <div className="flex shrink-0 flex-nowrap items-center gap-2">
        <Button
          variant="outline"
          size={isFullView ? "sm" : "xs"}
          leftIcon={<SearchIcon className="h-3.5 w-3.5" />}
          onClick={onOpenSearch}
          aria-label={EXPLORER_COPY.SEARCH_LABEL}
          title={`${EXPLORER_COPY.SEARCH_LABEL} (/)`}
          className={cn(!isFullView && "h-8 whitespace-nowrap")}
        >
          <span
            className={cn(
              isFullView ? "inline" : "hidden @[900px]:inline",
            )}
          >
            {EXPLORER_COPY.SEARCH_LABEL}
          </span>
        </Button>

        <div ref={menuRef} className="relative">
          <Button
            variant="outline"
            size={isFullView ? "sm" : "xs"}
            leftIcon={<SlidersIcon className="h-3.5 w-3.5" />}
            rightIcon={
              <ChevronDownIcon
                className={cn(
                  "h-3 w-3",
                  !isFullView && "hidden @[900px]:inline",
                )}
              />
            }
            aria-label={EXPLORER_COPY.VIEW_MENU_LABEL}
            title={EXPLORER_COPY.VIEW_MENU_LABEL}
            aria-expanded={viewMenuOpen}
            aria-haspopup="menu"
            onClick={() => setViewMenuOpen((prev) => !prev)}
            className={cn(!isFullView && "h-8 whitespace-nowrap")}
          >
            <span
              className={cn(
                isFullView ? "inline" : "hidden @[900px]:inline",
              )}
            >
              {EXPLORER_COPY.VIEW_MENU_LABEL}
            </span>
          </Button>

          {viewMenuOpen && (
            <div
              role="menu"
              aria-label="Diagram view options"
              className="absolute right-0 top-full z-40 mt-1.5 w-[280px] rounded-lg border border-line bg-surface p-2 shadow-lg"
            >
              <p className="px-2.5 pb-1 pt-0.5 text-[12px] font-semibold uppercase tracking-wider text-text-3">
                {activeAdapterId === "request_flow"
                  ? EXPLORER_COPY.VIEW_SECTION_FLOW
                  : EXPLORER_COPY.VIEW_SECTION_FILE_MAP}
              </p>

              {modes.supportsFailurePaths && (
                <>
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={options.showFailurePaths}
                    onClick={onToggleFailurePaths}
                    className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
                  >
                    <span>{EXPLORER_COPY.VIEW_FAILURE_PATHS}</span>
                    {options.showFailurePaths && (
                      <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                    )}
                  </button>
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={options.showLegend}
                    onClick={onToggleLegend}
                    className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
                  >
                    <span>{EXPLORER_COPY.VIEW_SHOW_LEGEND}</span>
                    {options.showLegend && (
                      <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                    )}
                  </button>
                </>
              )}

              {modes.supportsGroupBy && (
                <>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={options.groupBy === "folder"}
                    onClick={() => onGroupByChange("folder")}
                    className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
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
                    className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
                  >
                    <span>{EXPLORER_COPY.VIEW_GROUP_BY_LAYER}</span>
                    {options.groupBy === "layer" && (
                      <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                    )}
                  </button>
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={options.showNotScanned}
                    onClick={onToggleNotScanned}
                    className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
                  >
                    <span>{EXPLORER_COPY.VIEW_SHOW_NOT_SCANNED}</span>
                    {options.showNotScanned && (
                      <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                    )}
                  </button>
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={options.bundleFolderEdges}
                    onClick={onToggleBundleEdges}
                    className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
                  >
                    <span>{EXPLORER_COPY.VIEW_BUNDLE_EDGES}</span>
                    {options.bundleFolderEdges && (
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
                    className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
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
                    className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
                  >
                    <span>{EXPLORER_COPY.VIEW_LIST_MODE}</span>
                    {options.fileMapListView && (
                      <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                    )}
                  </button>
                </>
              )}

              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={snap.focusMode}
                onClick={onToggleFocusMode}
                className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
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
                className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
              >
                <span>{EXPLORER_COPY.VIEW_RECALL_MODE}</span>
                {snap.recallMode && (
                  <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                )}
              </button>

              <div className="my-1.5 border-t border-line" />
              <p className="px-2.5 pb-1 text-[12px] font-semibold uppercase tracking-wider text-text-3">
                {EXPLORER_COPY.VIEW_SECTION_TOOLS}
              </p>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onCopyMermaid();
                  setViewMenuOpen(false);
                }}
                className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {copiedMermaid ? (
                    <CheckIcon className="h-3.5 w-3.5 text-sem-emerald-rule" />
                  ) : (
                    <CopyIcon className="h-3.5 w-3.5 text-text-3" />
                  )}
                  <span>
                    {copiedMermaid
                      ? EXPLORER_COPY.COPIED_MERMAID
                      : EXPLORER_COPY.COPY_MERMAID}
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenKeyboardHelp();
                  setViewMenuOpen(false);
                }}
                className="flex h-9 w-full items-center justify-between rounded-md px-2.5 text-left text-[13px] text-text-1 hover:bg-surface-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <HelpIcon className="h-3.5 w-3.5 text-text-3" />
                  <span>{EXPLORER_COPY.KEYBOARD_HELP_LABEL}</span>
                </span>
              </button>
            </div>
          )}
        </div>

        {isFullView ? (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<CloseIcon className="h-4 w-4" />}
            onClick={onCloseFullView}
            aria-label={EXPLORER_COPY.CLOSE_FULL_VIEW}
            className="whitespace-nowrap"
          >
            {EXPLORER_COPY.CLOSE_FULL_VIEW}
          </Button>
        ) : (
          onOpenFullView && (
            <Button
              variant="primary"
              size="xs"
              leftIcon={<MaximizeIcon className="h-3.5 w-3.5" />}
              onClick={onOpenFullView}
              aria-label={EXPLORER_COPY.OPEN_FULL_VIEW}
              className="h-8 whitespace-nowrap"
            >
              <span className="hidden @[900px]:inline">
                {EXPLORER_COPY.OPEN_FULL_VIEW}
              </span>
              <span className="@[900px]:hidden">
                {EXPLORER_COPY.OPEN_FULL_VIEW_COMPACT}
              </span>
            </Button>
          )
        )}
      </div>
    </div>
  );
}
