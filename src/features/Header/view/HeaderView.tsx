"use client";

import { HEADER_CONSTANTS } from "@/features/Header/model/constants/headerView.constants";
import { useActiveSection } from "@/features/Header/viewmodel/useActiveSection";
import { ThemeToggle } from "@/shared/components/ThemeToggle/ThemeToggle";
import { BrandLogo } from "./components/BrandLogo";
import { NavLinks } from "./components/NavLinks";

export function HeaderView() {
  const { activeSection, handleNavClick } = useActiveSection(
    HEADER_CONSTANTS.SECTION_IDS,
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-tertiary/20 bg-background/85 backdrop-blur-md transition-colors dark:border-tertiary/25">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 md:px-6 lg:px-8">
        <BrandLogo
          href={HEADER_CONSTANTS.BRAND.HREF}
          ariaLabel={HEADER_CONSTANTS.BRAND.ARIA_LABEL}
          logoSrc={HEADER_CONSTANTS.BRAND.LOGO_SRC}
          logoSize={HEADER_CONSTANTS.BRAND.LOGO_SIZE}
          wordmark={HEADER_CONSTANTS.BRAND.WORDMARK}
        />

        <div className="flex items-center gap-4 sm:gap-6">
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
