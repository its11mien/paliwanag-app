import type { MouseEvent } from "react";
import type {
  HeaderNavItem,
  HeaderSectionId,
} from "@/features/Header/model/types/headerView.types";
import { cn } from "@/shared/utils/cn.utils";
import { HEADER_VIEW_STYLES } from "../headerView.styles";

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
      <ul className={HEADER_VIEW_STYLES.NAV_LIST}>
        {items.map((item) => {
          const isActive = activeSection === item.id;

          return (
            <li key={item.id}>
              <a
                href={item.href}
                aria-current={isActive ? "location" : undefined}
                onClick={(event) => onNavClick(event, item)}
                className={cn(
                  HEADER_VIEW_STYLES.NAV_LINK_BASE,
                  isActive
                    ? HEADER_VIEW_STYLES.NAV_LINK_ACTIVE
                    : HEADER_VIEW_STYLES.NAV_LINK_INACTIVE,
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
