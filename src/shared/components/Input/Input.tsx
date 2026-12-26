"use client";

import { useId } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import type { ComponentSize } from "@/shared/types/ui.types";
import { cn } from "@/shared/utils/cn.utils";
import { INPUT_STYLES } from "./input.styles";

export interface InputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size"
> {
  label?: string;
  hint?: string;
  error?: string;
  size?: ComponentSize;
  leftAddon?: ReactNode;
  rightAddon?: ReactNode;
  isMonospace?: boolean;
  containerClassName?: string;
}

export function Input({
  id,
  label,
  hint,
  error,
  size = "md",
  leftAddon,
  rightAddon,
  isMonospace = false,
  required = false,
  disabled = false,
  className,
  containerClassName,
  "aria-describedby": ariaDescribedBy,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  const describedBy =
    [ariaDescribedBy, errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn(INPUT_STYLES.FIELD, containerClassName)}>
      {label && (
        <label htmlFor={inputId} className={INPUT_STYLES.LABEL}>
          {label}
          {required && (
            <span aria-hidden="true" className={INPUT_STYLES.REQUIRED_MARK}>
              *
            </span>
          )}
        </label>
      )}

      <div
        className={cn(
          INPUT_STYLES.CONTROL_WRAPPER,
          INPUT_STYLES.SIZES[size],
          error ? INPUT_STYLES.CONTROL_ERROR : INPUT_STYLES.CONTROL_DEFAULT,
          disabled && INPUT_STYLES.CONTROL_DISABLED,
        )}
      >
        {leftAddon && (
          <span aria-hidden="true" className={INPUT_STYLES.ADDON}>
            {leftAddon}
          </span>
        )}
        <input
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            INPUT_STYLES.INPUT,
            isMonospace && INPUT_STYLES.MONOSPACE,
            className,
          )}
          {...props}
        />
        {rightAddon && (
          <span aria-hidden="true" className={INPUT_STYLES.ADDON}>
            {rightAddon}
          </span>
        )}
      </div>

      {error ? (
        <p id={errorId} role="alert" className={INPUT_STYLES.ERROR}>
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className={INPUT_STYLES.HINT}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}
