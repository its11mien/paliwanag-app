import type { ReactNode } from "react";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { cn } from "@/shared/utils/cn";
import { MAIN_LAYOUT_STYLES } from "./mainLayout.styles";

export interface MainLayoutProps {
  header?: ReactNode;
  footer?: ReactNode;
  skipLinkLabel?: string;
  className?: string;
  children?: ReactNode;
}

export function MainLayout({
  header,
  footer,
  skipLinkLabel = UI_CONSTANTS.SKIP_TO_CONTENT_LABEL,
  className,
  children,
}: MainLayoutProps) {
  return (
    <div className={cn(MAIN_LAYOUT_STYLES.ROOT, className)}>
      <a
        href={`#${UI_CONSTANTS.SKIP_TO_CONTENT_ID}`}
        className={MAIN_LAYOUT_STYLES.SKIP_LINK}
      >
        {skipLinkLabel}
      </a>

      {header && (
        <header className={MAIN_LAYOUT_STYLES.HEADER}>
          <div className={MAIN_LAYOUT_STYLES.HEADER_INNER}>{header}</div>
        </header>
      )}

      <main
        id={UI_CONSTANTS.SKIP_TO_CONTENT_ID}
        className={MAIN_LAYOUT_STYLES.MAIN}
      >
        {children}
      </main>

      {footer && (
        <footer className={MAIN_LAYOUT_STYLES.FOOTER}>
          <div className={MAIN_LAYOUT_STYLES.FOOTER_INNER}>{footer}</div>
        </footer>
      )}
    </div>
  );
}
