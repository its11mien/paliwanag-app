import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Spinner } from "@/shared/components/Spinner/Spinner";
import { cn } from "@/shared/utils/cn.utils";
import { BUTTON_STYLES } from "./button.styles";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof BUTTON_STYLES.VARIANTS;
  size?: keyof typeof BUTTON_STYLES.SIZES;
  isLoading?: boolean;
  loadingLabel?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  loadingLabel,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled = false,
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        BUTTON_STYLES.BASE,
        BUTTON_STYLES.VARIANTS[variant],
        BUTTON_STYLES.SIZES[size],
        fullWidth && BUTTON_STYLES.FULL_WIDTH,
        className,
      )}
      {...props}
    >
      {isLoading ? (
        <Spinner size="sm" tone="current" label={loadingLabel} />
      ) : (
        leftIcon && (
          <span aria-hidden="true" className={BUTTON_STYLES.ICON_SLOT}>
            {leftIcon}
          </span>
        )
      )}
      {children !== undefined && children !== null && <span>{children}</span>}
      {!isLoading && rightIcon && (
        <span aria-hidden="true" className={BUTTON_STYLES.ICON_SLOT}>
          {rightIcon}
        </span>
      )}
    </button>
  );
}
