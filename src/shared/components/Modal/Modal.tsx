"use client";

import { useEffect, useId } from "react";
import type { MouseEvent, ReactNode } from "react";
import { FiX } from "react-icons/fi";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import type { ComponentSize } from "@/shared/types/ui.types";
import { cn } from "@/shared/utils/cn.utils";
import { MODAL_STYLES } from "./modal.styles";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  footer?: ReactNode;
  size?: ComponentSize;
  closeOnBackdropClick?: boolean;
  closeLabel?: string;
  className?: string;
  children?: ReactNode;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  footer,
  size = "md",
  closeOnBackdropClick = true,
  closeLabel = UI_CONSTANTS.MODAL_CLOSE_LABEL,
  className,
  children,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (closeOnBackdropClick && event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className={MODAL_STYLES.BACKDROP}
      onClick={handleBackdropClick}
      data-testid="modal-backdrop"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        data-lenis-prevent
        className={cn(MODAL_STYLES.PANEL, MODAL_STYLES.SIZES[size], className)}
      >
        {(title || description) && (
          <div className={MODAL_STYLES.HEADER}>
            <div className={MODAL_STYLES.TITLE_GROUP}>
              {title && (
                <h2 id={titleId} className={MODAL_STYLES.TITLE}>
                  {title}
                </h2>
              )}
              {description && (
                <p id={descriptionId} className={MODAL_STYLES.DESCRIPTION}>
                  {description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className={MODAL_STYLES.CLOSE_BUTTON}
            >
              <FiX aria-hidden="true" />
            </button>
          </div>
        )}

        <div className={MODAL_STYLES.BODY}>{children}</div>

        {footer && <div className={MODAL_STYLES.FOOTER}>{footer}</div>}
      </div>
    </div>
  );
}
