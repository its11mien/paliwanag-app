"use client";

import { HEADER_CONSTANTS } from "@/features/Header/model/constants/headerView.constants";
import { useActiveSection } from "@/features/Header/viewmodel/useActiveSection";
import { ThemeToggle } from "@/shared/components/ThemeToggle/ThemeToggle";
import { BrandLogo } from "./components/BrandLogo";
import { NavLinks } from "./components/NavLinks";
import { HEADER_VIEW_STYLES } from "./headerView.styles";

export function HeaderView() {
  const { activeSection, handleNavClick } = useActiveSection(
    HEADER_CONSTANTS.SECTION_IDS,
  );

  return (
    <header className={HEADER_VIEW_STYLES.HEADER}>
      <div className={HEADER_VIEW_STYLES.CONTAINER}>
        <BrandLogo
          href={HEADER_CONSTANTS.BRAND.HREF}
          ariaLabel={HEADER_CONSTANTS.BRAND.ARIA_LABEL}
          logoSrc={HEADER_CONSTANTS.BRAND.LOGO_SRC}
          logoSize={HEADER_CONSTANTS.BRAND.LOGO_SIZE}
          wordmark={HEADER_CONSTANTS.BRAND.WORDMARK}
        />

        <div className={HEADER_VIEW_STYLES.RIGHT_GROUP}>
          <NavLinks
            items={HEADER_CONSTANTS.NAV_ITEMS}
            ariaLabel={HEADER_CONSTANTS.NAV_ARIA_LABEL}
            activeSection={activeSection}
            onNavClick={handleNavClick}
          />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
