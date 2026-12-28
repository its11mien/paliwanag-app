"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { HEADER_CONSTANTS } from "@/features/Header/model/constants/headerView.constants";
import { useActiveSection } from "@/features/Header/viewmodel/useActiveSection";
import { Badge } from "@/shared/components/Badge/Badge";
import { BrandWordmark } from "@/shared/components/BrandWordmark/BrandWordmark";
import { Button } from "@/shared/components/Button/Button";
import { startDemoTourSession } from "@/shared/components/DemoTour/tourSession.utils";
import { ThemeToggle } from "@/shared/components/ThemeToggle/ThemeToggle";
import { NavLinks } from "./components/NavLinks";

export function HeaderView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { activeSection, handleNavClick } = useActiveSection(
    HEADER_CONSTANTS.SECTION_IDS,
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const appStepLabel = pathname
    ? HEADER_CONSTANTS.APP_HEADER.ROUTE_STEPS[pathname]
    : undefined;
  const isAppRoute = Boolean(appStepLabel);
  const isSampleMode = searchParams?.get("mode") === "demo";

  const MenuIcon = HEADER_CONSTANTS.ICONS.MENU;
  const CloseIcon = HEADER_CONSTANTS.ICONS.CLOSE;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-line bg-background transition-colors">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-5 md:px-8 xl:px-10 [@media(max-height:460px)]:h-12">
        <div className="flex min-w-0 items-center gap-4">
          <BrandWordmark
            size="header"
            onNavigate={() => setIsMobileMenuOpen(false)}
          />
          {isAppRoute && (
            <div className="hidden items-center gap-2.5 border-l border-line pl-4 sm:flex">
              <span className="font-mono text-xs font-medium text-tertiary">
                {appStepLabel}
              </span>
              {isSampleMode && (
                <Badge tone="warning" size="sm">
                  {HEADER_CONSTANTS.APP_HEADER.SAMPLE_BADGE_LABEL}
                </Badge>
              )}
            </div>
          )}
        </div>

        {isAppRoute ? (
          <div className="flex items-center gap-3">
            {isSampleMode && (
              <Badge tone="warning" size="sm" className="sm:hidden">
                {HEADER_CONSTANTS.APP_HEADER.SAMPLE_BADGE_LABEL}
              </Badge>
            )}
            <ThemeToggle />
            <Link
              href={HEADER_CONSTANTS.BRAND.HREF}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {HEADER_CONSTANTS.APP_HEADER.EXIT_LABEL}
            </Link>
          </div>
        ) : (
          <>
            <div className="hidden items-center gap-6 md:flex">
              <NavLinks
                items={HEADER_CONSTANTS.NAV_ITEMS}
                ariaLabel={HEADER_CONSTANTS.NAV_ARIA_LABEL}
                activeSection={activeSection}
                onNavClick={handleNavClick}
              />
              <a
                href={HEADER_CONSTANTS.GITHUB_LINK.HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md py-1 text-sm text-tertiary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {HEADER_CONSTANTS.GITHUB_LINK.LABEL}
              </a>
              <ThemeToggle />
              <Link
                href={HEADER_CONSTANTS.CTA.HREF}
                onClick={() => startDemoTourSession(0)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-line bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {HEADER_CONSTANTS.CTA.LABEL}
              </Link>
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <ThemeToggle />
              <Button
                variant="ghost"
                size="icon"
                aria-label={
                  isMobileMenuOpen
                    ? HEADER_CONSTANTS.MOBILE_MENU_CLOSE_LABEL
                    : HEADER_CONSTANTS.MOBILE_MENU_OPEN_LABEL
                }
                aria-expanded={isMobileMenuOpen}
                onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              >
                {isMobileMenuOpen ? (
                  <CloseIcon aria-hidden="true" className="h-5 w-5" />
                ) : (
                  <MenuIcon aria-hidden="true" className="h-5 w-5" />
                )}
              </Button>
            </div>
          </>
        )}
      </div>

      {!isAppRoute && isMobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={HEADER_CONSTANTS.NAV_ARIA_LABEL}
          className="fixed inset-0 top-16 z-50 flex flex-col justify-between bg-background px-5 py-6 md:hidden"
        >
          <nav aria-label={HEADER_CONSTANTS.NAV_ARIA_LABEL}>
            <ul className="flex flex-col divide-y divide-line">
              {HEADER_CONSTANTS.NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    onClick={(event) => {
                      handleNavClick(event, item);
                      setIsMobileMenuOpen(false);
                    }}
                    className="flex min-h-[48px] items-center text-base font-medium text-foreground"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={HEADER_CONSTANTS.GITHUB_LINK.HREF}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-[48px] items-center text-base font-medium text-tertiary hover:text-foreground"
                >
                  {HEADER_CONSTANTS.GITHUB_LINK.LABEL}
                </a>
              </li>
            </ul>
          </nav>

          <Link
            href={HEADER_CONSTANTS.CTA.HREF}
            onClick={() => {
              startDemoTourSession(0);
              setIsMobileMenuOpen(false);
            }}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-lg bg-foreground text-base font-medium text-surface dark:bg-primary dark:text-primary-foreground"
          >
            {HEADER_CONSTANTS.CTA.LABEL}
          </Link>
        </div>
      )}
    </header>
  );
}
