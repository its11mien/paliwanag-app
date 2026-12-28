"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSmoothScroll } from "@/shared/components/SmoothScrollProvider/SmoothScrollProvider";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { cn } from "@/shared/utils/cn.utils";

export interface BrandWordmarkProps {
  href?: string;
  size?: "header" | "footer";
  className?: string;
  onNavigate?: () => void;
}

const SIZE_CONFIG = {
  header: {
    markClass: "h-[28px] w-auto sm:h-[30px]",
    textClass: "text-[26px] sm:text-[28px]",
  },
  footer: {
    markClass: "h-[40px] w-auto",
    textClass: "text-[36px]",
  },
} as const;

export function BrandWordmark({
  href = "/",
  size = "header",
  className,
  onNavigate,
}: BrandWordmarkProps) {
  const pathname = usePathname();
  const { scrollToTop } = useSmoothScroll();
  const styles = SIZE_CONFIG[size];

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onNavigate?.();

    if (pathname === "/" && href === "/") {
      event.preventDefault();
      scrollToTop();

      if (typeof window !== "undefined") {
        if (window.location.hash && window.history?.replaceState) {
          window.history.replaceState(null, "", "/");
        }
        const mainTarget = document.getElementById(
          UI_CONSTANTS.SKIP_TO_CONTENT_ID,
        );
        if (mainTarget) {
          if (!mainTarget.hasAttribute("tabindex")) {
            mainTarget.setAttribute("tabindex", "-1");
          }
          mainTarget.focus({ preventScroll: true });
        }
      }
    }
  };

  return (
    <Link
      href={href}
      aria-label="Paliwanag"
      onClick={handleClick}
      className={cn(
        "inline-flex items-baseline rounded-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <svg
        viewBox="230 136 586 770"
        fill="none"
        aria-hidden="true"
        className={cn("shrink-0 translate-y-[0.14em]", styles.markClass)}
      >
        <path
          fill="currentColor"
          d="M262 214 C300 156 372 138 478 138 C662 138 814 276 814 460 C814 644 660 764 494 764 C450 764 418 756 392 744 L392 834 C392 884 356 904 318 882 C268 852 232 804 232 736 L232 340 C232 290 242 246 262 214Z"
        />
        <path
          fill="var(--color-highlight, #F2C94C)"
          stroke="var(--color-highlight, #F2C94C)"
          strokeWidth="20"
          strokeLinejoin="round"
          d="M430 306 L616 306 L616 576 L706 660 Q660 696 600 708 L540 602 L540 366 Z"
        />
        <circle cx="494" cy="484" r="17" fill="var(--color-highlight, #F2C94C)" />
      </svg>
      <span
        aria-hidden="true"
        className={cn(
          "-ml-[0.04em] font-serif font-medium leading-none tracking-tight text-foreground",
          styles.textClass,
        )}
      >
        aliwanag
      </span>
    </Link>
  );
}
