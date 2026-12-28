"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { scanGitHubRepo } from "@/lib/github/client.github";
import type { ScannedRepo } from "@/lib/types/repo.types";
import type { WorkflowStep } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
import { STORAGE_KEYS } from "@/shared/constants/storage.constants";
import { getStorageItem } from "@/shared/utils/storage.utils";

interface ScanState {
  readonly requestedUrl: string | null;
  readonly repo: ScannedRepo | null;
  readonly error: string | null;
}

export interface UseFileReviewPageResult {
  repo: ScannedRepo | null;
  isDemoMode: boolean;
  isLoading: boolean;
  error: string | null;
  requestedRepoUrl: string | null;
  handleContinue: () => void;
  handleChangeRepo: () => void;
  handleStepClick: (step: WorkflowStep) => void;
}

export const useFileReviewPage = (): UseFileReviewPageResult => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = searchParams.get("mode");
  const repoParam = searchParams.get("repo")?.trim() || null;
  const shouldScanLive = Boolean(repoParam) && mode !== "demo";

  const [scanState, setScanState] = useState<ScanState>({
    requestedUrl: null,
    repo: null,
    error: null,
  });

  useEffect(() => {
    if (!shouldScanLive || !repoParam) {
      return undefined;
    }

    const controller = new AbortController();
    const token = getStorageItem(STORAGE_KEYS.GITHUB_PAT);

    scanGitHubRepo({
      url: repoParam,
      token,
      signal: controller.signal,
    })
      .then((scanned) => {
        if (!controller.signal.aborted) {
          setScanState({
            requestedUrl: repoParam,
            repo: scanned,
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          err instanceof Error && err.message
            ? err.message
            : "Failed to scan the GitHub repository.";
        setScanState({
          requestedUrl: repoParam,
          repo: null,
          error: message,
        });
      });

    return () => {
      controller.abort();
    };
  }, [shouldScanLive, repoParam]);

  const isLoading =
    shouldScanLive && scanState.requestedUrl !== repoParam;

  const repo = shouldScanLive
    ? scanState.requestedUrl === repoParam
      ? scanState.repo
      : null
    : DEMO_REPO;

  const error =
    shouldScanLive && scanState.requestedUrl === repoParam
      ? scanState.error
      : null;

  const handleChangeRepo = useCallback(() => {
    router.push(ROUTE_PATHS.HOME);
  }, [router]);

  const handleContinue = useCallback(() => {
    const query =
      repo?.source === "demo" || mode === "demo"
        ? "?mode=demo"
        : repoParam
          ? `?repo=${encodeURIComponent(repoParam)}`
          : "";
    router.push(`${ROUTE_PATHS.KEY}${query}`);
  }, [router, repo, mode, repoParam]);

  const handleStepClick = useCallback(
    (step: WorkflowStep) => {
      if (step === "repo") {
        router.push(ROUTE_PATHS.HOME);
      }
    },
    [router],
  );

  return {
    repo,
    isDemoMode: mode === "demo",
    isLoading,
    error,
    requestedRepoUrl: repoParam,
    handleContinue,
    handleChangeRepo,
    handleStepClick,
  };
};
