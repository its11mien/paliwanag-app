"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { Button } from "@/shared/components/Button/Button";
import { useSmoothScroll } from "@/shared/components/SmoothScrollProvider/SmoothScrollProvider";
import { cn } from "@/shared/utils/cn.utils";
import {
  EXPLORER_COPY,
  EXPLORER_ICONS,
  EXPLORER_MOTION,
} from "./explorer.constants";
import { EXPLORER_STYLES } from "./explorer.styles";
import type { ExplorerInputData } from "./explorer.types";
import { ExplorerCanvas } from "./ExplorerCanvas";
import type { ExplorerCanvasCommands } from "./ExplorerCanvas";
import { ExplorerDetailsPanel } from "./ExplorerDetailsPanel";
import { ExplorerKeyboardOverlay } from "./ExplorerKeyboardOverlay";
import { ExplorerSearch } from "./ExplorerSearch";
import { ExplorerStepBar } from "./ExplorerStepBar";
import { ExplorerToolbar } from "./ExplorerToolbar";
import { useExplorerViewModel } from "./useExplorerViewModel";

export interface ExplorerShellProps {
  input: ExplorerInputData;
}

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const isMobileViewport = (): boolean =>
  typeof window !== "undefined" && window.innerWidth < 768;

type DialogPhase = "closed" | "opening" | "open" | "closing";

export function ExplorerShell({ input }: ExplorerShellProps) {
  const vm = useExplorerViewModel(input);
  const { stopScroll, startScroll } = useSmoothScroll();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [dialogPhase, setDialogPhase] = useState<DialogPhase>("closed");
  const [dialogTransform, setDialogTransform] = useState<string>("none");
  const [chromeVisible, setChromeVisible] = useState(false);
  const [isViewportLocked, setIsViewportLocked] = useState(false);
  const [cssRotatedLandscape, setCssRotatedLandscape] = useState(false);

  const inlineCardRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inlineCommandsRef = useRef<ExplorerCanvasCommands | null>(null);
  const fullCommandsRef = useRef<ExplorerCanvasCommands | null>(null);

  const isDialogMounted = dialogPhase !== "closed";
  const isAnimationSettled = dialogPhase === "open";

  const computeFlipTransform = useCallback((): string => {
    if (prefersReducedMotion() || !inlineCardRef.current) {
      return "none";
    }
    const rect = inlineCardRef.current.getBoundingClientRect();
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const sx = Math.max(0.15, rect.width / vw);
    const sy = Math.max(0.15, rect.height / vh);
    const tx = rect.left + rect.width / 2 - vw / 2;
    const ty = rect.top + rect.height / 2 - vh / 2;
    return `translate3d(${tx}px, ${ty}px, 0) scale(${sx}, ${sy})`;
  }, []);

  const handleOpenFullView = useCallback(() => {
    const reduced = prefersReducedMotion();
    const duration = reduced
      ? EXPLORER_MOTION.REDUCED_MS
      : isMobileViewport()
        ? EXPLORER_MOTION.MOBILE_OPEN_MS
        : EXPLORER_MOTION.DESKTOP_OPEN_MS;

    setChromeVisible(false);
    setDialogTransform(computeFlipTransform());
    setDialogPhase("opening");

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setDialogTransform("translate3d(0px, 0px, 0) scale(1, 1)");
      });
    });

    window.setTimeout(() => {
      setChromeVisible(true);
    }, reduced ? 0 : EXPLORER_MOTION.CHROME_DELAY_MS);

    window.setTimeout(() => {
      setDialogPhase("open");
      dialogRef.current?.focus();
    }, duration);
  }, [computeFlipTransform]);

  const handleCloseFullView = useCallback(() => {
    const reduced = prefersReducedMotion();
    const duration = reduced
      ? EXPLORER_MOTION.REDUCED_MS
      : isMobileViewport()
        ? EXPLORER_MOTION.MOBILE_OPEN_MS
        : EXPLORER_MOTION.DESKTOP_OPEN_MS;

    setCssRotatedLandscape(false);
    setChromeVisible(false);
    setDialogPhase("closing");
    // Reverse to the inline card's CURRENT rect (in case page scrolled)
    setDialogTransform(computeFlipTransform());

    window.setTimeout(() => {
      setDialogPhase("closed");
      setDialogTransform("none");
      const btn = inlineCardRef.current?.querySelector<HTMLButtonElement>(
        `button[aria-label="${EXPLORER_COPY.OPEN_FULL_VIEW}"]`,
      );
      btn?.focus();
    }, duration);
  }, [computeFlipTransform]);

  const handleRequestLandscape = useCallback(async () => {
    if (cssRotatedLandscape) {
      setCssRotatedLandscape(false);
      return;
    }
    try {
      if (dialogRef.current?.requestFullscreen) {
        await dialogRef.current.requestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock("landscape");
        return;
      }
    } catch {
      // Fallback cleanly to 90deg CSS landscape rotation on unsupported browsers
    }
    setCssRotatedLandscape(true);
  }, [cssRotatedLandscape]);

  // Body scroll lock + Lenis stop while full view is mounted
  useEffect(() => {
    if (!isDialogMounted || typeof document === "undefined") {
      return undefined;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    stopScroll();
    return () => {
      document.body.style.overflow = prevOverflow;
      startScroll();
    };
  }, [isDialogMounted, stopScroll, startScroll]);

  // Unified keyboard map across both adapters (works in full view & when explorer has focus)
  useEffect(() => {
    const activeCommands = isDialogMounted ? fullCommandsRef : inlineCommandsRef;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      // Ctrl/Cmd + K opens search anywhere inside explorer
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        if (isDialogMounted || inlineCardRef.current?.contains(target)) {
          event.preventDefault();
          vm.setSearchOpen(true);
        }
        return;
      }

      if (isTyping) return;

      // Only handle global shortcuts when full view is open or focus is inside inline explorer
      const insideExplorer =
        isDialogMounted ||
        Boolean(target && inlineCardRef.current?.contains(target));
      if (!insideExplorer) return;

      if (event.key === "Escape") {
        event.preventDefault();
        if (vm.isSearchOpen) {
          vm.setSearchOpen(false);
        } else if (vm.isKeyboardHelpOpen) {
          vm.setKeyboardHelpOpen(false);
        } else if (vm.store.getSnapshot().selectedNodeId) {
          vm.handleSelectNode(null, false);
        } else if (isDialogMounted) {
          handleCloseFullView();
        }
        return;
      }

      if (event.key === "/") {
        event.preventDefault();
        vm.setSearchOpen(true);
      } else if (event.key === "?") {
        event.preventDefault();
        vm.setKeyboardHelpOpen(!vm.isKeyboardHelpOpen);
      } else if (event.key.toLowerCase() === "f" && !isDialogMounted) {
        event.preventDefault();
        handleOpenFullView();
      } else if (event.key.toLowerCase() === "h") {
        event.preventDefault();
        vm.toggleFocusMode();
      } else if (event.key === "0") {
        event.preventDefault();
        activeCommands.current?.resetView();
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        activeCommands.current?.zoomIn();
      } else if (event.key === "-") {
        event.preventDefault();
        activeCommands.current?.zoomOut();
      } else if (event.key === "[") {
        event.preventDefault();
        vm.handleStepChange(vm.activeStepIndex - 1);
      } else if (event.key === "]") {
        event.preventDefault();
        vm.handleStepChange(vm.activeStepIndex + 1);
      } else if (event.key === " ") {
        event.preventDefault();
        vm.handleTogglePlay();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        vm.moveSelectionByDirection("right");
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        vm.moveSelectionByDirection("left");
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        vm.moveSelectionByDirection("up");
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        vm.moveSelectionByDirection("down");
      } else if (event.key === "Enter") {
        const snap = vm.store.getSnapshot();
        if (!snap.selectedNodeId && vm.activeAdapter.nodes[0]) {
          event.preventDefault();
          vm.handleSelectNode(vm.activeAdapter.nodes[0].id, false);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDialogMounted, vm, handleCloseFullView, handleOpenFullView]);

  const RotateIcon = EXPLORER_ICONS.ROTATE_PHONE;
  const animDurationMs = prefersReducedMotion()
    ? EXPLORER_MOTION.REDUCED_MS
    : isMobileViewport()
      ? EXPLORER_MOTION.MOBILE_OPEN_MS
      : EXPLORER_MOTION.DESKTOP_OPEN_MS;

  return (
    <>
      {/* Shared Inline Card — swaps adapters without remounting or changing height */}
      <div
        ref={inlineCardRef}
        tabIndex={-1}
        className={EXPLORER_STYLES.INLINE_CARD}
      >
        <ExplorerToolbar
          activeAdapterId={vm.activeAdapterId}
          hasFileMap={vm.hasFileMap}
          modes={vm.activeAdapter.modes}
          options={vm.options}
          store={vm.store}
          copiedMermaid={vm.copiedMermaid}
          isFullView={false}
          onSelectAdapter={vm.setActiveAdapterId}
          onReadingLevelChange={vm.setReadingLevel}
          onToggleFailurePaths={vm.toggleFailurePaths}
          onToggleLegend={vm.toggleLegend}
          onGroupByChange={vm.setGroupBy}
          onToggleNotScanned={vm.toggleNotScanned}
          onToggleBundleEdges={vm.toggleBundleEdges}
          onToggleMostImported={vm.toggleMostImportedLens}
          onToggleFileMapListView={vm.toggleFileMapListView}
          onToggleFocusMode={vm.toggleFocusMode}
          onToggleRecallMode={vm.toggleRecallMode}
          onOpenSearch={() => vm.setSearchOpen(true)}
          onCopyMermaid={vm.handleCopyMermaid}
          onOpenKeyboardHelp={() => vm.setKeyboardHelpOpen(true)}
          onOpenFullView={handleOpenFullView}
        />

        {/* 40px inline context strip (Starts when ... / Ends when ...) */}
        {vm.activeAdapter.steps.length >= 2 && (
          <div className={cn("hidden md:flex", EXPLORER_STYLES.CONTEXT_STRIP)}>
            <span className="min-w-0 truncate">
              <strong className="font-semibold text-text-1">Starts:</strong>{" "}
              {vm.activeAdapter.steps[0].title}
            </span>
            <span className="min-w-0 truncate text-right">
              <strong className="font-semibold text-text-1">Ends:</strong>{" "}
              {vm.activeAdapter.steps[vm.activeAdapter.steps.length - 1].title}
            </span>
          </div>
        )}

        {/* Inline body: desktop/tablet canvas (with anchored popover) + mobile vertical step list */}
        <div className="relative">
          {/* Desktop & Tablet inline canvas (hidden on mobile when step list is primary) */}
          <div
            className={cn(
              "relative flex-col",
              vm.activeAdapter.steps.length > 0 ? "hidden md:flex" : "flex",
              EXPLORER_STYLES.CANVAS_INLINE_HEIGHT,
            )}
          >
            <ExplorerCanvas
              adapter={vm.activeAdapter}
              store={vm.store}
              isFullView={false}
              isViewportLocked={isViewportLocked}
              isAnimationSettled={true}
              isHintVisible={vm.isHintVisible}
              pendingPanNodeId={vm.pendingPanNodeId}
              commandsRef={inlineCommandsRef}
              getSavedTabViewport={vm.getSavedTabViewport}
              saveTabViewport={vm.saveTabViewport}
              onClearPendingPan={vm.clearPendingPan}
              onSelectNode={vm.handleSelectNode}
              onHoverNode={vm.handleHoverNode}
              onHoverEdge={vm.handleHoverEdge}
              onDismissHint={vm.dismissHint}
              onToggleViewportLock={() => setIsViewportLocked((p) => !p)}
              onOpenFullView={handleOpenFullView}
              onCrossLink={vm.handleCrossLink}
            >
              <ExplorerSearch
                isOpen={!isDialogMounted && vm.isSearchOpen}
                nodes={vm.activeAdapter.nodes}
                onSelect={vm.handleSearchSelect}
                onClose={() => vm.setSearchOpen(false)}
              />
              <ExplorerKeyboardOverlay
                isOpen={!isDialogMounted && vm.isKeyboardHelpOpen}
                onClose={() => vm.setKeyboardHelpOpen(false)}
              />
            </ExplorerCanvas>
          </div>

          <div className={vm.activeAdapter.steps.length > 0 ? "hidden md:block" : undefined}>
            <ExplorerStepBar
              stepBarLabel={vm.activeAdapter.stepBarLabel}
              steps={vm.activeAdapter.steps}
              activeStepIndex={vm.activeStepIndex}
              isPlaying={vm.isPlaying}
              readingLevel={vm.options.readingLevel}
              modes={vm.activeAdapter.modes}
              legend={vm.activeAdapter.legend}
              showLegendInline={vm.options.showLegend}
              isFullView={false}
              lifecycle={vm.activeAdapter.lifecycle}
              store={vm.store}
              visitedCount={vm.visitedCount}
              totalNodes={vm.totalNodeCount}
              bestOrderScore={vm.bestOrderScore}
              hasFileMap={vm.hasFileMap}
              onStepChange={vm.handleStepChange}
              onTogglePlay={vm.handleTogglePlay}
              onToggleOrderCheck={vm.toggleOrderCheckMode}
              onShowAllRecall={vm.showAllRecallNodes}
              onCrossLink={vm.handleCrossLink}
            />
          </div>

          {/* Mobile default: vertical step list with indented branches + "View map" full-screen CTA */}
          {vm.activeAdapter.steps.length > 0 && (
            <div className="space-y-3 border-t border-line bg-surface-page p-4 md:hidden">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={handleOpenFullView}
              >
                {EXPLORER_COPY.VIEW_MAP_MOBILE}
              </Button>
              <ol className="divide-y divide-line rounded-lg border border-line bg-surface">
                {vm.activeAdapter.steps.map((step, idx) => (
                  <li
                    key={step.id}
                    className={cn(
                      step.isBranch &&
                        "border-l-2 border-l-sem-amber-rule bg-surface-2/40 pl-4",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        vm.handleStepChange(idx);
                        vm.handleSelectNode(step.nodeId, false);
                      }}
                      className="flex min-h-[44px] w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-surface-2 cursor-pointer"
                    >
                      <span
                        className={cn(
                          "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-semibold",
                          step.isBranch
                            ? "border-sem-amber-border bg-sem-amber-bg text-sem-amber-text"
                            : "border-line bg-surface-2 text-text-2",
                        )}
                      >
                        {step.isBranch ? "↳" : idx + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold text-text-1">
                          {step.title}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[14px] text-text-2">
                          {vm.options.readingLevel === "technical"
                            ? step.technical
                            : step.plain}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>

      {/* Full-View Portal Dialog with shared-element FLIP expand/collapse animation */}
      {isClient &&
        isDialogMounted &&
        createPortal(
          <div
            data-lenis-prevent
            className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain"
          >
            {/* Scrim fades over 200ms */}
            <div
              aria-hidden="true"
              onClick={handleCloseFullView}
              style={{
                transitionDuration: `${
                  prefersReducedMotion()
                    ? EXPLORER_MOTION.REDUCED_MS
                    : EXPLORER_MOTION.SCRIM_MS
                }ms`,
              }}
              className={cn(
                "fixed inset-0 bg-black/55 transition-opacity",
                dialogPhase === "closing" ? "opacity-0" : "opacity-100",
              )}
            />

            {/* Animated dialog surface */}
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={`${vm.activeAdapter.label} full view explorer`}
              tabIndex={-1}
              style={{
                transform: cssRotatedLandscape
                  ? "rotate(90deg)"
                  : dialogTransform,
                width: cssRotatedLandscape ? "100vh" : "100vw",
                height: cssRotatedLandscape ? "100vw" : "100dvh",
                transitionProperty: "transform, opacity",
                transitionDuration: `${animDurationMs}ms`,
                transitionTimingFunction: EXPLORER_MOTION.EASE,
                opacity: dialogPhase === "closing" ? 0.25 : 1,
              }}
              className="relative z-10 flex flex-col overflow-hidden bg-surface outline-none"
            >
              {/* Mobile portrait rotate helper */}
              <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2 px-3 py-1.5 text-xs text-text-2 sm:hidden">
                <span>{EXPLORER_COPY.ROTATE_HINT}</span>
                <Button
                  variant="outline"
                  size="xs"
                  leftIcon={<RotateIcon className="h-3.5 w-3.5" />}
                  onClick={handleRequestLandscape}
                >
                  {cssRotatedLandscape
                    ? EXPLORER_COPY.EXIT_ROTATE_BUTTON
                    : EXPLORER_COPY.ROTATE_BUTTON}
                </Button>
              </div>

              <div
                className={cn(
                  "transition-opacity duration-200",
                  chromeVisible ? "opacity-100" : "opacity-0",
                )}
              >
                <ExplorerToolbar
                  activeAdapterId={vm.activeAdapterId}
                  hasFileMap={vm.hasFileMap}
                  modes={vm.activeAdapter.modes}
                  options={vm.options}
                  store={vm.store}
                  copiedMermaid={vm.copiedMermaid}
                  isFullView={true}
                  onSelectAdapter={vm.setActiveAdapterId}
                  onReadingLevelChange={vm.setReadingLevel}
                  onToggleFailurePaths={vm.toggleFailurePaths}
                  onToggleLegend={vm.toggleLegend}
                  onGroupByChange={vm.setGroupBy}
                  onToggleNotScanned={vm.toggleNotScanned}
                  onToggleBundleEdges={vm.toggleBundleEdges}
                  onToggleMostImported={vm.toggleMostImportedLens}
                  onToggleFileMapListView={vm.toggleFileMapListView}
                  onToggleFocusMode={vm.toggleFocusMode}
                  onToggleRecallMode={vm.toggleRecallMode}
                  onOpenSearch={() => vm.setSearchOpen(true)}
                  onCopyMermaid={vm.handleCopyMermaid}
                  onOpenKeyboardHelp={() => vm.setKeyboardHelpOpen(true)}
                  onCloseFullView={handleCloseFullView}
                />
              </div>

              <ExplorerCanvas
                adapter={vm.activeAdapter}
                store={vm.store}
                isFullView={true}
                isViewportLocked={isViewportLocked}
                isAnimationSettled={isAnimationSettled}
                isHintVisible={vm.isHintVisible}
                pendingPanNodeId={vm.pendingPanNodeId}
                commandsRef={fullCommandsRef}
                getSavedTabViewport={vm.getSavedTabViewport}
                saveTabViewport={vm.saveTabViewport}
                onClearPendingPan={vm.clearPendingPan}
                onSelectNode={vm.handleSelectNode}
                onHoverNode={vm.handleHoverNode}
                onHoverEdge={vm.handleHoverEdge}
                onDismissHint={vm.dismissHint}
                onToggleViewportLock={() => setIsViewportLocked((p) => !p)}
              >
                <ExplorerSearch
                  isOpen={vm.isSearchOpen}
                  nodes={vm.activeAdapter.nodes}
                  onSelect={vm.handleSearchSelect}
                  onClose={() => vm.setSearchOpen(false)}
                />
                <ExplorerKeyboardOverlay
                  isOpen={vm.isKeyboardHelpOpen}
                  onClose={() => vm.setKeyboardHelpOpen(false)}
                />
                <ExplorerDetailsPanel
                  nodeDetails={vm.activeAdapter.nodeDetails}
                  store={vm.store}
                  onClose={() => vm.handleSelectNode(null, false)}
                  onCrossLink={vm.handleCrossLink}
                  onSelectNode={(id) => vm.handleSelectNode(id, false)}
                />
              </ExplorerCanvas>

              <div
                className={cn(
                  "transition-opacity duration-200",
                  chromeVisible ? "opacity-100" : "opacity-0",
                )}
              >
                <ExplorerStepBar
                  stepBarLabel={vm.activeAdapter.stepBarLabel}
                  steps={vm.activeAdapter.steps}
                  activeStepIndex={vm.activeStepIndex}
                  isPlaying={vm.isPlaying}
                  readingLevel={vm.options.readingLevel}
                  modes={vm.activeAdapter.modes}
                  legend={vm.activeAdapter.legend}
                  showLegendInline={false}
                  isFullView={true}
                  lifecycle={vm.activeAdapter.lifecycle}
                  store={vm.store}
                  visitedCount={vm.visitedCount}
                  totalNodes={vm.totalNodeCount}
                  bestOrderScore={vm.bestOrderScore}
                  hasFileMap={vm.hasFileMap}
                  onStepChange={vm.handleStepChange}
                  onTogglePlay={vm.handleTogglePlay}
                  onToggleOrderCheck={vm.toggleOrderCheckMode}
                  onShowAllRecall={vm.showAllRecallNodes}
                  onCrossLink={vm.handleCrossLink}
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
