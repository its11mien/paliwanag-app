"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { HEADER_CONSTANTS } from "@/features/Header/model/constants/headerView.constants";
import type {
  HeaderNavItem,
  HeaderSectionId,
} from "@/features/Header/model/types/headerView.types";

const resolveSectionFromHash = (
  sectionIds: readonly HeaderSectionId[],
): HeaderSectionId | null => {
  if (typeof window === "undefined") {
    return null;
  }

  const hashId = window.location.hash.replace(/^#/, "");
  return sectionIds.find((id) => id === hashId) ?? null;
};

const subscribeHash = (onStoreChange: () => void): (() => void) => {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener("hashchange", onStoreChange);
  return () => {
    window.removeEventListener("hashchange", onStoreChange);
  };
};

export interface UseActiveSectionResult {
  activeSection: HeaderSectionId | null;
  handleNavClick: (
    event: Pick<MouseEvent<HTMLAnchorElement>, "preventDefault">,
    item: HeaderNavItem,
  ) => void;
}

export const useActiveSection = (
  sectionIds: readonly HeaderSectionId[] = HEADER_CONSTANTS.SECTION_IDS,
): UseActiveSectionResult => {
  const pathname = usePathname();
  const isLandingPage = pathname === "/" || !pathname;
  const hashSection = useSyncExternalStore(
    subscribeHash,
    () => (isLandingPage ? resolveSectionFromHash(sectionIds) : null),
    () => null,
  );
  const [observedSection, setObservedSection] =
    useState<HeaderSectionId | null>(null);

  const activeSection = isLandingPage ? (observedSection ?? hashSection) : null;

  useEffect(() => {
    if (typeof window === "undefined" || !isLandingPage) {
      return undefined;
    }

    const handleHashChange = () => {
      const matched = resolveSectionFromHash(sectionIds);
      if (matched) {
        setObservedSection(matched);
      }
    };

    window.addEventListener("hashchange", handleHashChange);

    if (typeof IntersectionObserver === "undefined") {
      return () => {
        window.removeEventListener("hashchange", handleHashChange);
      };
    }

    const visibleRatios = new Map<HeaderSectionId, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.id as HeaderSectionId;
          if (!sectionIds.includes(id)) {
            return;
          }

          if (entry.isIntersecting) {
            visibleRatios.set(id, entry.intersectionRatio);
          } else {
            visibleRatios.delete(id);
          }
        });

        let nextActive: HeaderSectionId | null = null;
        let bestRatio = -1;

        for (const id of sectionIds) {
          const ratio = visibleRatios.get(id);
          if (ratio !== undefined && ratio > bestRatio) {
            bestRatio = ratio;
            nextActive = id;
          }
        }

        if (nextActive !== null) {
          setObservedSection(nextActive);
        }
      },
      {
        rootMargin: HEADER_CONSTANTS.SCROLL_SPY.ROOT_MARGIN,
        threshold: HEADER_CONSTANTS.SCROLL_SPY.THRESHOLDS,
      },
    );

    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);

    elements.forEach((element) => observer.observe(element));

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      observer.disconnect();
    };
  }, [isLandingPage, sectionIds]);

  const handleNavClick = useCallback(
    (
      event: Pick<MouseEvent<HTMLAnchorElement>, "preventDefault">,
      item: HeaderNavItem,
    ) => {
      event.preventDefault();
      setObservedSection(item.id);

      const target = document.getElementById(item.id);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });

      if (typeof window !== "undefined" && window.history?.pushState) {
        window.history.pushState(null, "", item.href);
      }
    },
    [],
  );

  return { activeSection, handleNavClick };
};
