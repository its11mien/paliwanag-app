import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/shared/utils/cn.utils";
import { CARD_STYLES } from "./card.styles";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: "div" | "section" | "article";
  variant?: keyof typeof CARD_STYLES.VARIANTS;
  padding?: keyof typeof CARD_STYLES.PADDING;
  interactive?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
}

export function Card({
  as = "div",
  variant = "default",
  padding = "md",
  interactive = false,
  header,
  footer,
  className,
  children,
  ...props
}: CardProps) {
  const Component = as;

  return (
    <Component
      className={cn(
        CARD_STYLES.BASE,
        CARD_STYLES.VARIANTS[variant],
        CARD_STYLES.PADDING[padding],
        interactive && CARD_STYLES.INTERACTIVE,
        className,
      )}
      {...props}
    >
      {header && <div className={CARD_STYLES.HEADER}>{header}</div>}
      {children}
      {footer && <div className={CARD_STYLES.FOOTER}>{footer}</div>}
    </Component>
  );
}
