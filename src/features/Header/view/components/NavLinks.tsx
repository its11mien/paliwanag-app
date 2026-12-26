import type { MouseEvent } from "react";
import type {
  HeaderNavItem,
  HeaderSectionId,
} from "@/features/Header/model/types/headerView.types";
import { cn } from "@/shared/utils/cn.utils";

export interface NavLinksProps {
  items: readonly HeaderNavItem[];
  ariaLabel: string;
  activeSection: HeaderSectionId | null;
  onNavClick: (
    event: MouseEvent<HTMLAnchorElement>,
    item: HeaderNavItem,
  ) => void;
}

export function NavLinks({
  items,
  ariaLabel,
  activeSection,
  onNavClick,
}: NavLinksProps) {
  return (
    <nav aria-label={ariaLabel}>
      <ul className="flex items-center gap-4 sm:gap-6">
        {items.map((item) => {
          const isActive = activeSection === item.id;

          return (
            <li key={item.id}>
              <a
                href={item.href}
                aria-current={isActive ? "location" : undefined}
                onClick={(event) => onNavClick(event, item)}
                className={cn(
                  "rounded-md py-1 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  isActive
                    ? "text-primary font-medium"
                    : "text-tertiary hover:text-foreground dark:text-foreground/70 dark:hover:text-foreground",
                )}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
