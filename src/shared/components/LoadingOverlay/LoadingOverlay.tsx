"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { FiCheck } from "react-icons/fi";
import { Button } from "@/shared/components/Button/Button";
import { Spinner } from "@/shared/components/Spinner/Spinner";
import { cn } from "@/shared/utils/cn.utils";
import { LOADING_OVERLAY_STYLES } from "./LoadingOverlay.styles";

export interface LoadingOverlayProps {
  isOpen: boolean;
  title?: string;
  steps?: readonly string[];
  currentStepIndex?: number;
  subtitle?: string;
  cancelLabel?: string;
  onCancel?: () => void;
}

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function LoadingOverlay({
  isOpen,
  title = "Loading...",
  steps = [],
  currentStepIndex = 0,
  subtitle,
  cancelLabel = "Cancel",
  onCancel,
}: LoadingOverlayProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") {
      return;
    }

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, [isOpen]);

  if (!isClient || !isOpen) {
    return null;
  }

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-lenis-prevent
      className={LOADING_OVERLAY_STYLES.BACKDROP}
    >
      <div className={LOADING_OVERLAY_STYLES.CARD}>
        <div className={LOADING_OVERLAY_STYLES.HEADER}>
          <span
            aria-hidden="true"
            className={LOADING_OVERLAY_STYLES.SPINNER_WRAP}
          >
            <Spinner size="md" tone="current" />
          </span>
          <div className="min-w-0 flex-1">
            <p className={LOADING_OVERLAY_STYLES.TITLE}>{title}</p>
            {subtitle && (
              <p className={LOADING_OVERLAY_STYLES.SUBTITLE}>{subtitle}</p>
            )}
          </div>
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
                  {isCompleted ? (
                    <span
                      aria-hidden="true"
                      className={LOADING_OVERLAY_STYLES.STEP_ICON_COMPLETED}
                    >
                      <FiCheck className="h-3 w-3" />
                    </span>
                  ) : isActive ? (
                    <span
                      aria-hidden="true"
                      className={LOADING_OVERLAY_STYLES.STEP_ICON_ACTIVE}
                    >
                      <span
                        className={LOADING_OVERLAY_STYLES.STEP_DOT_ACTIVE}
                      />
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className={LOADING_OVERLAY_STYLES.STEP_ICON_UPCOMING}
                    >
                      <span
                        className={LOADING_OVERLAY_STYLES.STEP_DOT_UPCOMING}
                      />
                    </span>
                  )}
                  <span>{step}</span>
                </li>
              );
            })}
          </ol>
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
