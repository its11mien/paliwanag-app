"use client";

import { useCallback } from "react";
import { PRIVACY_CONSTANTS } from "@/features/LandingPage/Privacy/model/constants/privacyView.constants";

export interface UsePrivacyCtaResult {
  handleScanRepoClick: () => void;
}

export const usePrivacyCta = (): UsePrivacyCtaResult => {
  const handleScanRepoClick = useCallback(() => {
    if (typeof document !== "undefined") {
      const repoInput = document.querySelector<HTMLInputElement>(
        PRIVACY_CONSTANTS.CTA.REPO_INPUT_SELECTOR,
      );

      if (repoInput) {
        repoInput.scrollIntoView({ behavior: "smooth", block: "center" });
        repoInput.focus({ preventScroll: true });
        return;
      }
    }

    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  return { handleScanRepoClick };
};
