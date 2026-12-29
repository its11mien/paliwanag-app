"use client";

import { useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { KeySetupGeneratePayload } from "@/features/KeySetup/model/types/keySetupView.types";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { getCachedScannedRepo } from "@/lib/github/cache.github";
import { parseGitHubRepoUrl } from "@/lib/github/client.github";
import type { ScannedRepo } from "@/lib/types/repo.types";
import type { WorkflowStep } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";

export interface UseKeySetupPageResult {
  repo: ScannedRepo;
  isDemoMode: boolean;
  handleGenerate: (payload: KeySetupGeneratePayload) => void;
  handleStepClick: (step: WorkflowStep) => void;
}

export const useKeySetupPage = (): UseKeySetupPageResult => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = searchParams.get("mode");
  const repoParam = searchParams.get("repo")?.trim() || null;

  const repo = useMemo<ScannedRepo>(() => {
    if (!repoParam || mode === "demo") {
      return DEMO_REPO;
    }

    const cached = getCachedScannedRepo(repoParam);
    if (cached) {
      return cached;
    }

    try {
      const coords = parseGitHubRepoUrl(repoParam);
      return {
        ...DEMO_REPO,
        owner: coords.owner,
        name: coords.name,
        url: coords.url,
        source: "live",
      };
    } catch {
      return DEMO_REPO;
    }
  }, [repoParam, mode]);

  const handleStepClick = useCallback(
    (step: WorkflowStep) => {
      if (step === "repo") {
        router.push(ROUTE_PATHS.HOME);
        return;
      }

      if (step === "files") {
        const query =
          mode === "demo"
            ? "?mode=demo"
            : repoParam
              ? `?repo=${encodeURIComponent(repoParam)}`
              : "";
        router.push(`${ROUTE_PATHS.FILES}${query}`);
      }
    },
    [router, mode, repoParam],
  );

  const handleGenerate = useCallback(
    (payload: KeySetupGeneratePayload) => {
      const params = new URLSearchParams();
      params.set("provider", payload.provider);
      if (payload.isSampleMode) {
        params.set("mode", "demo");
      } else if (repoParam) {
        params.set("repo", repoParam);
      }
      router.push(`${ROUTE_PATHS.NOTES}?${params.toString()}`);
    },
    [router, repoParam],
  );

  return {
    repo,
    isDemoMode: mode === "demo",
    handleGenerate,
    handleStepClick,
  };
};
