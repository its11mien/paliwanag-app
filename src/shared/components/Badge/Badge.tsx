import type { HTMLAttributes } from "react";
import { cn } from "@/shared/utils/cn.utils";
import { BADGE_STYLES } from "./badge.styles";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: keyof typeof BADGE_STYLES.TONES;
  size?: keyof typeof BADGE_STYLES.SIZES;
  withDot?: boolean;
}

export function Badge({
  tone = "primary",
  size = "md",
  withDot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        BADGE_STYLES.BASE,
        BADGE_STYLES.TONES[tone],
        BADGE_STYLES.SIZES[size],
        className,
      )}
      {...props}
    >
      {withDot && <span aria-hidden="true" className={BADGE_STYLES.DOT_BASE} />}
      {children}
    </span>
  );
}
