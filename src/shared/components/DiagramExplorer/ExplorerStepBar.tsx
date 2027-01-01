"use client";

import { Button } from "@/shared/components/Button/Button";
import type { JobLifecycleSummary } from "@/shared/components/DataFlowDiagram/dataFlowLayout.utils";
import { cn } from "@/shared/utils/cn.utils";
import { EXPLORER_COPY, EXPLORER_ICONS } from "./explorer.constants";
import { EXPLORER_STYLES } from "./explorer.styles";
import { useExplorerStoreState } from "./explorerStore";
import type { ExplorerInteractionStore } from "./explorerStore";
import type {
  ExplorerCrossLink,
  ExplorerLegendItem,
  ExplorerModes,
  ExplorerReadingLevel,
  ExplorerStep,
} from "./explorer.types";

export interface ExplorerStepBarProps {
  stepBarLabel: string;
  steps: readonly ExplorerStep[];
  activeStepIndex: number;
  isPlaying: boolean;
  readingLevel: ExplorerReadingLevel;
  modes: ExplorerModes;
  legend: readonly ExplorerLegendItem[];
  showLegendInline: boolean;
  isFullView: boolean;
  lifecycle?: JobLifecycleSummary | null;
  store: ExplorerInteractionStore;
  visitedCount: number;
  totalNodes: number;
  bestOrderScore: number;
  hasFileMap: boolean;
  onStepChange: (index: number) => void;
  onTogglePlay: () => void;
  onToggleOrderCheck: () => void;
  onShowAllRecall: () => void;
  onCrossLink: (link: ExplorerCrossLink) => void;
}

export function ExplorerStepBar({
  stepBarLabel,
  steps,
  activeStepIndex,
  isPlaying,
  readingLevel,
  modes,
  legend,
  showLegendInline,
  isFullView,
  lifecycle,
  store,
  visitedCount,
  totalNodes,
  bestOrderScore,
  hasFileMap,
  onStepChange,
  onTogglePlay,
  onToggleOrderCheck,
  onShowAllRecall,
  onCrossLink,
}: ExplorerStepBarProps) {
  const snap = useExplorerStoreState(store);
  const currentStep = steps[activeStepIndex] ?? steps[0];

  const PrevIcon = EXPLORER_ICONS.CHEVRON_LEFT;
  const NextIcon = EXPLORER_ICONS.CHEVRON_RIGHT;
  const PlayIcon = EXPLORER_ICONS.PLAY;
  const PauseIcon = EXPLORER_ICONS.PAUSE;
  const ArrowRightIcon = EXPLORER_ICONS.ARROW_RIGHT;

  return (
    <div className="border-t border-line bg-surface">
      {/* Recall mode bar */}
      {snap.recallMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2 px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-text-1">
            <span className="font-semibold">
              {snap.orderCheckMode
                ? EXPLORER_COPY.RECALL_ORDER_PROGRESS(
                    snap.orderPickedIds.length,
                    totalNodes,
                  )
                : EXPLORER_COPY.RECALL_BANNER_PROMPT}
            </span>
            {snap.wrongPickNodeId && (
              <span className="rounded border border-sem-amber-border bg-sem-amber-bg px-2 py-0.5 font-medium text-sem-amber-text">
                {EXPLORER_COPY.RECALL_NOT_YET}
              </span>
            )}
            {modes.supportsOrderCheck && bestOrderScore > 0 && (
              <span className="font-mono text-text-3">
                {EXPLORER_COPY.RECALL_BEST_SCORE(bestOrderScore, totalNodes)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {modes.supportsOrderCheck && (
              <Button
                variant={snap.orderCheckMode ? "primary" : "outline"}
                size="xs"
                onClick={onToggleOrderCheck}
              >
                {EXPLORER_COPY.RECALL_CHECK_ORDER}
              </Button>
            )}
            <Button variant="outline" size="xs" onClick={onShowAllRecall}>
              {EXPLORER_COPY.RECALL_SHOW_ALL}
            </Button>
          </div>
        </div>
      )}

      {/* Main unified step bar: 64px inline, 72px full view */}
      {currentStep && (
        <div
          className={
            isFullView
              ? EXPLORER_STYLES.STEP_BAR_FULL
              : EXPLORER_STYLES.STEP_BAR_INLINE
          }
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-[14px] font-semibold text-text-1">
                {stepBarLabel} {activeStepIndex + 1} of {steps.length} ·{" "}
                {currentStep.title}
              </span>
              {totalNodes > 0 && (
                <span className="shrink-0 font-mono text-[13px] text-text-3">
                  {EXPLORER_COPY.EXPLORED_FORMAT(visitedCount, totalNodes)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <p
                className={cn(
                  "min-w-0 flex-1 text-text-2",
                  isFullView
                    ? "line-clamp-2 text-[15px] leading-snug"
                    : "truncate text-[14px]",
                )}
              >
                {readingLevel === "technical"
                  ? currentStep.technical
                  : currentStep.plain}
              </p>
              {hasFileMap &&
                modes.supportsReadingLevel &&
                currentStep.linkedFilePath && (
                  <button
                    type="button"
                    onClick={() =>
                      onCrossLink({
                        targetAdapter: "file_map",
                        targetNodeId: currentStep.linkedFilePath!,
                        label: "Where in the code?",
                      })
                    }
                    className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-text-2 underline-offset-4 hover:text-text-1 hover:underline cursor-pointer"
                  >
                    <span>Where in the code?</span>
                    <ArrowRightIcon aria-hidden="true" className="h-3 w-3" />
                  </button>
                )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              disabled={activeStepIndex <= 0}
              leftIcon={<PrevIcon className="h-3.5 w-3.5" />}
              onClick={() => onStepChange(activeStepIndex - 1)}
              aria-label={EXPLORER_COPY.STEP_PREV}
              className="h-8"
            >
              {EXPLORER_COPY.STEP_PREV}
            </Button>
            <Button
              variant="primary"
              size="xs"
              leftIcon={
                isPlaying ? (
                  <PauseIcon className="h-3.5 w-3.5" />
                ) : (
                  <PlayIcon className="h-3.5 w-3.5" />
                )
              }
              onClick={onTogglePlay}
              aria-label={
                isPlaying ? EXPLORER_COPY.STEP_PAUSE : EXPLORER_COPY.STEP_PLAY
              }
              className="h-8"
            >
              {isPlaying ? EXPLORER_COPY.STEP_PAUSE : EXPLORER_COPY.STEP_PLAY}
            </Button>
            <Button
              variant="outline"
              size="xs"
              disabled={activeStepIndex >= steps.length - 1}
              rightIcon={<NextIcon className="h-3.5 w-3.5" />}
              onClick={() => onStepChange(activeStepIndex + 1)}
              aria-label={EXPLORER_COPY.STEP_NEXT}
              className="h-8"
            >
              {EXPLORER_COPY.STEP_NEXT}
            </Button>
          </div>
        </div>
      )}

      {/* Optional inline legend (when toggled in View menu) + job lifecycle strip */}
      {((!isFullView && showLegendInline && legend.length > 0) || lifecycle) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface-page px-3 py-1.5 text-xs text-text-3">
          {!isFullView && showLegendInline && legend.length > 0 ? (
            <div className="flex flex-wrap items-center gap-3">
              {legend.map((item) => (
                <span key={item.id} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={
                      item.style === "solid"
                        ? "inline-block h-0.5 w-4 bg-text-2"
                        : item.style === "dashed-amber"
                          ? "inline-block w-4 border-t-2 border-dashed border-sem-amber-rule"
                          : item.style === "dashed-red"
                            ? "inline-block w-4 border-t-2 border-dashed border-sem-red-rule"
                            : "inline-block w-4 border-t-2 border-dashed border-text-3"
                    }
                  />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          ) : (
            <span />
          )}

          {lifecycle && (
            <div
              aria-label="Job state lifecycle"
              className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-text-2"
            >
              <span className="text-text-3">States:</span>
              {lifecycle.happyStates.map((st, i) => (
                <span key={st} className="inline-flex items-center gap-1">
                  <span className="rounded border border-line bg-surface px-1.5 py-0.5 text-text-1">
                    {st}
                  </span>
                  {i < lifecycle.happyStates.length - 1 && (
                    <span aria-hidden="true">→</span>
                  )}
                </span>
              ))}
              {lifecycle.terminalFailure && (
                <span className="rounded border border-sem-amber-border bg-sem-amber-bg px-1.5 py-0.5 text-sem-amber-text">
                  / {lifecycle.terminalFailure}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
