"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";
import { Button } from "@/shared/components/Button/Button";
import { useSmoothScroll } from "@/shared/components/SmoothScrollProvider/SmoothScrollProvider";
import { cn } from "@/shared/utils/cn.utils";
import { DEMO_TOUR_STYLES } from "./demoTour.styles";
import {
  clearDemoTourSession,
  readDemoTourSession,
  updateDemoTourStep,
} from "./tourSession.utils";
import { DEMO_TOUR_STEPS, getTourStepsForRoute } from "./tourSteps";
import type { DemoTourRoute, DemoTourStep } from "./tourSteps";

const SCROLL_BLOCK_KEYS = new Set([
  " ",
  "PageUp",
  "PageDown",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
]);

const SPOTLIGHT_PADDING = 8;
const TOOLTIP_GAP = 14;
const VIEWPORT_MARGIN = 16;
const TOOLTIP_MAX_WIDTH = 380;
const TOOLTIP_ESTIMATED_HEIGHT = 230;

interface SpotlightRect {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

export interface TooltipPosition {
  readonly top: number;
  readonly left: number;
}

export const computeViewportSafeTooltipPosition = (
  rect: SpotlightRect,
  viewportWidth: number,
  viewportHeight: number,
  cardHeight: number = TOOLTIP_ESTIMATED_HEIGHT,
): TooltipPosition => {
  const safeCardWidth = Math.min(
    TOOLTIP_MAX_WIDTH,
    Math.max(0, viewportWidth - VIEWPORT_MARGIN * 2),
  );
  const maxLeft = Math.max(
    VIEWPORT_MARGIN,
    viewportWidth - safeCardWidth - VIEWPORT_MARGIN,
  );
  const clampedLeft = Math.max(VIEWPORT_MARGIN, Math.min(rect.left, maxLeft));

  const maxTop = Math.max(
    VIEWPORT_MARGIN,
    viewportHeight - cardHeight - VIEWPORT_MARGIN,
  );

  // Prefer placing below the target if the entire card fits inside the viewport.
  const belowTop = rect.top + rect.height + TOOLTIP_GAP;
  if (belowTop + cardHeight <= viewportHeight - VIEWPORT_MARGIN) {
    return { top: belowTop, left: clampedLeft };
  }

  // Otherwise flip above the target if there is room above.
  const aboveTop = rect.top - cardHeight - TOOLTIP_GAP;
  if (aboveTop >= VIEWPORT_MARGIN) {
    return { top: aboveTop, left: clampedLeft };
  }

  // Fallback for very tall targets: clamp cleanly inside the visible viewport.
  const clampedTop = Math.max(VIEWPORT_MARGIN, Math.min(belowTop, maxTop));
  return { top: clampedTop, left: clampedLeft };
};

export interface DemoTourProps {
  route?: DemoTourRoute;
  steps?: readonly DemoTourStep[];
  isOpen: boolean;
  autoStart?: boolean;
  nextRoute?: string;
  onNavigateNext?: (href: string) => void;
  onOpenChange: (open: boolean) => void;
}

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function DemoTour({
  route,
  steps,
  isOpen,
  autoStart = false,
  nextRoute,
  onNavigateNext,
  onOpenChange,
}: DemoTourProps) {
  const { stopScroll, startScroll } = useSmoothScroll();
  const [stepIndex, setStepIndex] = useState(0);
  const [availableStepIds, setAvailableStepIds] = useState<
    readonly string[] | null
  >(null);
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(
    null,
  );
  const [tooltipPos, setTooltipPos] = useState<TooltipPosition | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const candidateSteps = useMemo<readonly DemoTourStep[]>(() => {
    if (steps) {
      return steps;
    }
    return route ? getTourStepsForRoute(route) : DEMO_TOUR_STEPS;
  }, [steps, route]);

  const activeSteps = useMemo<readonly DemoTourStep[]>(() => {
    if (availableStepIds === null) {
      return candidateSteps;
    }
    const idSet = new Set(availableStepIds);
    return candidateSteps.filter((step) => idSet.has(step.id));
  }, [candidateSteps, availableStepIds]);

  useEffect(() => {
    if (candidateSteps.length === 0) {
      return;
    }

    const session = readDemoTourSession();
    if (autoStart || session?.active) {
      onOpenChange(true);
    }
  }, [autoStart, candidateSteps.length, onOpenChange]);

  const safeStepIndex = Math.min(
    stepIndex,
    Math.max(0, activeSteps.length - 1),
  );
  const currentStep = activeSteps[safeStepIndex];

  const handleClose = useCallback(() => {
    clearDemoTourSession();
    setStepIndex(0);
    setAvailableStepIds(null);
    onOpenChange(false);
    prevFocusRef.current?.focus();
  }, [onOpenChange]);

  const handleNext = useCallback(() => {
    if (safeStepIndex >= activeSteps.length - 1) {
      const session = readDemoTourSession();
      if (nextRoute && onNavigateNext && session?.active) {
        updateDemoTourStep(0);
        onOpenChange(false);
        onNavigateNext(nextRoute);
        return;
      }
      handleClose();
      return;
    }
    const nextIdx = safeStepIndex + 1;
    updateDemoTourStep(nextIdx);
    setStepIndex(nextIdx);
  }, [
    safeStepIndex,
    activeSteps.length,
    nextRoute,
    onNavigateNext,
    onOpenChange,
    handleClose,
  ]);

  const handleBack = useCallback(() => {
    const prevIdx = Math.max(0, safeStepIndex - 1);
    updateDemoTourStep(prevIdx);
    setStepIndex(prevIdx);
  }, [safeStepIndex]);

  // Strict scroll-lock (CSS + Lenis + wheel/touch/keyboard) while open; restore on close/unmount.
  useEffect(() => {
    if (!isOpen || !currentStep || typeof document === "undefined") {
      return;
    }

    prevFocusRef.current = document.activeElement as HTMLElement | null;
    stopScroll();

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlGutter = html.style.scrollbarGutter;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    html.style.scrollbarGutter = "stable";
    body.style.overflow = "hidden";

    const blockUserScroll = (event: Event) => {
      if (
        cardRef.current &&
        event.target instanceof Node &&
        cardRef.current.contains(event.target)
      ) {
        return;
      }
      event.preventDefault();
    };

    window.addEventListener("wheel", blockUserScroll, { passive: false });
    window.addEventListener("touchmove", blockUserScroll, { passive: false });

    return () => {
      window.removeEventListener("wheel", blockUserScroll);
      window.removeEventListener("touchmove", blockUserScroll);
      html.style.overflow = prevHtmlOverflow;
      html.style.scrollbarGutter = prevHtmlGutter;
      body.style.overflow = prevBodyOverflow;
      startScroll();
    };
  }, [isOpen, currentStep, stopScroll, startScroll]);

  const measureAndPosition = useCallback(
    (shouldScrollIntoView: boolean) => {
      if (!isOpen || !currentStep || typeof document === "undefined") {
        setSpotlightRect(null);
        setTooltipPos(null);
        return;
      }

      const element = document.querySelector(currentStep.target);
      if (!element) {
        setSpotlightRect(null);
        setTooltipPos(null);
        return;
      }

      if (
        shouldScrollIntoView &&
        typeof element.scrollIntoView === "function"
      ) {
        const html = document.documentElement;
        const body = document.body;
        const lockedHtml = html.style.overflow;
        const lockedBody = body.style.overflow;

        html.style.overflow = "";
        body.style.overflow = "";
        element.scrollIntoView({ behavior: "instant", block: "center" });
        html.style.overflow = lockedHtml;
        body.style.overflow = lockedBody;
      }

      const rect = element.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setSpotlightRect(null);
        setTooltipPos(null);
        return;
      }

      const paddedRect: SpotlightRect = {
        top: Math.max(SPOTLIGHT_PADDING, rect.top - SPOTLIGHT_PADDING),
        left: Math.max(SPOTLIGHT_PADDING, rect.left - SPOTLIGHT_PADDING),
        width: rect.width + SPOTLIGHT_PADDING * 2,
        height: rect.height + SPOTLIGHT_PADDING * 2,
      };

      const measuredHeight =
        cardRef.current && cardRef.current.offsetHeight > 0
          ? cardRef.current.offsetHeight
          : TOOLTIP_ESTIMATED_HEIGHT;

      setSpotlightRect(paddedRect);
      setTooltipPos(
        computeViewportSafeTooltipPosition(
          paddedRect,
          window.innerWidth,
          window.innerHeight,
          measuredHeight,
        ),
      );
    },
    [isOpen, currentStep],
  );

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") {
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      const existingIds = candidateSteps
        .filter((step) => document.querySelector(step.target) !== null)
        .map((step) => step.id);
      setAvailableStepIds(existingIds);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, candidateSteps]);

  useEffect(() => {
    if (!isOpen || !currentStep) {
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      measureAndPosition(true);
    });

    const handleResize = () => {
      measureAndPosition(false);
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen, currentStep, measureAndPosition]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
        return;
      }

      const insideCard =
        cardRef.current !== null &&
        event.target instanceof Node &&
        cardRef.current.contains(event.target);

      if (event.key === "Tab" && cardRef.current) {
        const focusables = Array.from(
          cardRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
        return;
      }

      if (!insideCard && SCROLL_BLOCK_KEYS.has(event.key)) {
        event.preventDefault();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  if (!isClient || !isOpen || !currentStep) {
    return null;
  }

  const isFirstStep = safeStepIndex === 0;
  const isLastStep = safeStepIndex === activeSteps.length - 1;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-tour-title"
      aria-describedby="demo-tour-description"
      data-lenis-prevent
      className={DEMO_TOUR_STYLES.PORTAL_ROOT}
    >
      <div
        aria-hidden="true"
        data-lenis-prevent
        onClick={handleClose}
        className={
          spotlightRect
            ? DEMO_TOUR_STYLES.CLICK_CATCHER
            : DEMO_TOUR_STYLES.BACKDROP_FALLBACK
        }
      />

      {spotlightRect && (
        <div
          aria-hidden="true"
          data-testid="demo-tour-spotlight"
          className={DEMO_TOUR_STYLES.SPOTLIGHT}
          style={{
            top: spotlightRect.top,
            left: spotlightRect.left,
            width: spotlightRect.width,
            height: spotlightRect.height,
          }}
        />
      )}

      <div
        ref={cardRef}
        data-testid="demo-tour-card"
        data-lenis-prevent
        className={cn(
          DEMO_TOUR_STYLES.CARD,
          !tooltipPos && DEMO_TOUR_STYLES.CARD_CENTERED,
        )}
        style={
          tooltipPos
            ? { top: tooltipPos.top, left: tooltipPos.left }
            : undefined
        }
      >
        <div className={DEMO_TOUR_STYLES.HEADER}>
          <span aria-live="polite" className={DEMO_TOUR_STYLES.STEP_PILL}>
            Step {safeStepIndex + 1} of {activeSteps.length}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            aria-label="Close tour"
            className="h-9 w-9 text-tertiary hover:text-foreground"
          >
            <FiX aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>

        <h3 id="demo-tour-title" className={DEMO_TOUR_STYLES.TITLE}>
          {currentStep.title}
        </h3>
        <p id="demo-tour-description" className={DEMO_TOUR_STYLES.DESCRIPTION}>
          {currentStep.description}
        </p>

        <div className={DEMO_TOUR_STYLES.FOOTER}>
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Skip
          </Button>

          <div className={DEMO_TOUR_STYLES.NAV_GROUP}>
            <Button
              variant="outline"
              size="sm"
              onClick={handleBack}
              disabled={isFirstStep}
            >
              Back
            </Button>
            <Button variant="primary" size="sm" onClick={handleNext}>
              {isLastStep ? "Done" : "Next"}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
