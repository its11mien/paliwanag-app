"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { FiAlertTriangle, FiCheck } from "react-icons/fi";
import { Button } from "@/shared/components/Button/Button";
import { Spinner } from "@/shared/components/Spinner/Spinner";
import { cn } from "@/shared/utils/cn.utils";
import {
  formatElapsedClock,
  LOADING_OVERLAY_COPY,
  LOADING_THRESHOLDS,
} from "./loadingOverlay.constants";
import { LOADING_OVERLAY_STYLES } from "./LoadingOverlay.styles";

export interface LoadingOverlayProps {
  isOpen: boolean;
  title?: string;
  steps?: readonly string[];
  currentStepIndex?: number;
  subtitle?: string;
  providerLabel?: string;
  retryMessage?: string | null;
  cancelLabel?: string;
  onCancel?: () => void;
  onRetry?: () => void;
  onCopyPromptPack?: () => Promise<number | null> | number | null;
}

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function LoadingOverlay({
  isOpen,
  title = LOADING_OVERLAY_COPY.DEFAULT_TITLE,
  steps = [],
  currentStepIndex = 0,
  subtitle,
  providerLabel = "AI provider",
  retryMessage = null,
  cancelLabel = LOADING_OVERLAY_COPY.CANCEL_LABEL,
  onCancel,
  onRetry,
  onCopyPromptPack,
}: LoadingOverlayProps) {
  const titleId = useId();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const startMsRef = useRef<number>(0);
  const stageStartMsRef = useRef<number>(0);
  const prevStepRef = useRef<number>(currentStepIndex);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [stageElapsedSeconds, setStageElapsedSeconds] = useState(0);
  const [completedDurations, setCompletedDurations] = useState<
    Record<number, number>
  >({});
  const [nudgeDismissed, setNudgeDismissed] = useState(false);
  const [copiedTokens, setCopiedTokens] = useState<number | null>(null);

  // Elapsed timer based on performance.now() so it stays accurate in background tabs
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const now =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    startMsRef.current = now;
    stageStartMsRef.current = now;
    prevStepRef.current = currentStepIndex;

    const timer = window.setInterval(() => {
      const current =
        typeof performance !== "undefined" ? performance.now() : Date.now();
      setElapsedSeconds(Math.floor((current - startMsRef.current) / 1000));
      setStageElapsedSeconds(
        Math.floor((current - stageStartMsRef.current) / 1000),
      );
    }, 1000);

    return () => {
      window.clearInterval(timer);
      setElapsedSeconds(0);
      setStageElapsedSeconds(0);
      setCompletedDurations({});
      setNudgeDismissed(false);
      setCopiedTokens(null);
    };
    // Intentionally only reset clock when overlay opens/closes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Record per-stage duration on real stage transitions
  useEffect(() => {
    if (!isOpen) return;
    if (currentStepIndex !== prevStepRef.current) {
      const now =
        typeof performance !== "undefined" ? performance.now() : Date.now();
      const finishedStep = prevStepRef.current;
      const secs = Math.max(
        1,
        Math.round((now - stageStartMsRef.current) / 1000),
      );
      setCompletedDurations((prev) => ({ ...prev, [finishedStep]: secs }));
      stageStartMsRef.current = now;
      prevStepRef.current = currentStepIndex;
      setStageElapsedSeconds(0);
    }
  }, [isOpen, currentStepIndex]);

  // Lock body scroll & handle Esc = Cancel
  useEffect(() => {
    if (!isOpen || typeof document === "undefined") {
      return undefined;
    }

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && onCancel) {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onCancel]);

  if (!isClient || !isOpen) {
    return null;
  }

  const showFallback = elapsedSeconds >= LOADING_THRESHOLDS.FALLBACK_SECONDS;
  const showNudge =
    !showFallback &&
    !nudgeDismissed &&
    elapsedSeconds >= LOADING_THRESHOLDS.NUDGE_SECONDS;

  const progressPercent =
    steps.length > 0
      ? Math.min(100, Math.round(((currentStepIndex + 0.5) / steps.length) * 100))
      : 25;

  const activeStageLabel = steps[currentStepIndex] ?? title;
  const liveAnnouncement = showFallback
    ? LOADING_OVERLAY_COPY.FALLBACK_BODY(providerLabel)
    : showNudge
      ? `${LOADING_OVERLAY_COPY.NUDGE_EYEBROW}. ${LOADING_OVERLAY_COPY.NUDGE_BODY}`
      : retryMessage
        ? retryMessage
        : activeStageLabel;

  const handleCopyPack = async () => {
    if (!onCopyPromptPack) return;
    const tokens = await onCopyPromptPack();
    if (typeof tokens === "number" && tokens > 0) {
      setCopiedTokens(tokens);
    }
  };

  return createPortal(
    <div
      data-lenis-prevent
      className={LOADING_OVERLAY_STYLES.BACKDROP}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy="true"
        className={LOADING_OVERLAY_STYLES.CARD}
      >
        {/* Polite live region: announces ONLY on stage / nudge / fallback / retry changes */}
        <span role="status" aria-live="polite" className="sr-only">
          {liveAnnouncement}
        </span>

        <div className={LOADING_OVERLAY_STYLES.HEADER}>
          <h2 id={titleId} className={LOADING_OVERLAY_STYLES.TITLE}>
            {title}
          </h2>
          <span
            aria-label={`Elapsed time ${formatElapsedClock(elapsedSeconds)}`}
            className={LOADING_OVERLAY_STYLES.TIMER}
          >
            {formatElapsedClock(elapsedSeconds)}
          </span>
        </div>

        {subtitle && (
          <p className={LOADING_OVERLAY_STYLES.SUBTITLE}>{subtitle}</p>
        )}

        {/* 2px stage-based progress line */}
        <div className={LOADING_OVERLAY_STYLES.PROGRESS_TRACK}>
          <div
            style={{ width: `${progressPercent}%` }}
            className={LOADING_OVERLAY_STYLES.PROGRESS_FILL}
          />
        </div>

        {steps.length > 0 && (
          <ol className={LOADING_OVERLAY_STYLES.STEPS_LIST}>
            {steps.map((step, index) => {
              const isCompleted = index < currentStepIndex;
              const isActive = index === currentStepIndex;

              return (
                <li
                  key={step}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    LOADING_OVERLAY_STYLES.STEP_ROW,
                    isCompleted
                      ? LOADING_OVERLAY_STYLES.STEP_COMPLETED
                      : isActive
                        ? LOADING_OVERLAY_STYLES.STEP_ACTIVE
                        : LOADING_OVERLAY_STYLES.STEP_UPCOMING,
                  )}
                >
                  <span className={LOADING_OVERLAY_STYLES.STEP_LEFT}>
                    {isCompleted ? (
                      <FiCheck
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-text-2"
                      />
                    ) : isActive ? (
                      <span aria-hidden="true" className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
                        <Spinner size="sm" tone="current" />
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center font-mono text-xs text-text-3"
                      >
                        ○
                      </span>
                    )}
                    <span className="truncate">{step}</span>
                  </span>

                  {isCompleted && completedDurations[index] !== undefined && (
                    <span className={LOADING_OVERLAY_STYLES.STEP_DURATION}>
                      {formatElapsedClock(completedDurations[index])}
                    </span>
                  )}
                  {isActive && (
                    <span className={LOADING_OVERLAY_STYLES.STEP_DURATION}>
                      {formatElapsedClock(stageElapsedSeconds)}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {/* Retry notice — shown ONLY on actual retry (attempt > 1) */}
        {retryMessage && (
          <p className="mt-3 rounded-md border border-line bg-surface-2 px-3 py-2 text-xs text-text-2">
            {retryMessage}
          </p>
        )}

        {/* 20s Nudge */}
        {showNudge && (
          <div className={LOADING_OVERLAY_STYLES.CALLOUT_AMBER}>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sem-amber-text">
              <FiAlertTriangle
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 text-sem-amber-rule"
              />
              <span>{LOADING_OVERLAY_COPY.NUDGE_EYEBROW}</span>
            </div>
            <p className="mt-1 text-text-2">
              {LOADING_OVERLAY_COPY.NUDGE_BODY}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setNudgeDismissed(true)}
              >
                {LOADING_OVERLAY_COPY.KEEP_WAITING_LABEL}
              </Button>
            </div>
          </div>
        )}

        {/* 45s Fallback — Copy prompt pack does NOT cancel the running request */}
        {showFallback && (
          <div className={LOADING_OVERLAY_STYLES.CALLOUT_AMBER}>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sem-amber-text">
              <FiAlertTriangle
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 text-sem-amber-rule"
              />
              <span>{LOADING_OVERLAY_COPY.NUDGE_EYEBROW}</span>
            </div>
            <p className="mt-1 text-text-2">
              {LOADING_OVERLAY_COPY.FALLBACK_BODY(providerLabel)}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {onCopyPromptPack && (
                <Button variant="primary" size="xs" onClick={handleCopyPack}>
                  {copiedTokens !== null
                    ? LOADING_OVERLAY_COPY.COPIED_TOKENS_LABEL(copiedTokens)
                    : LOADING_OVERLAY_COPY.COPY_PROMPT_PACK_LABEL}
                </Button>
              )}
              {onRetry && (
                <Button variant="outline" size="xs" onClick={onRetry}>
                  {LOADING_OVERLAY_COPY.TRY_AGAIN_LABEL}
                </Button>
              )}
            </div>
          </div>
        )}

        {!showNudge && !showFallback && (
          <p className={LOADING_OVERLAY_STYLES.HINT_TEXT}>
            {LOADING_OVERLAY_COPY.DEFAULT_HINT}
          </p>
        )}

        {onCancel && (
          <div className={LOADING_OVERLAY_STYLES.FOOTER}>
            <Button variant="outline" size="sm" onClick={onCancel}>
              {cancelLabel}
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
