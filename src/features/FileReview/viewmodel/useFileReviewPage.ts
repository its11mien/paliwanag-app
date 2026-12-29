"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import {
  getCachedScannedRepo,
  setCachedScannedRepo,
} from "@/lib/github/cache.github";
import { scanGitHubRepo } from "@/lib/github/client.github";
import { PaliwanagLibError } from "@/lib/types/byok.types";
import type { LibErrorCode } from "@/lib/types/byok.types";
import type { ScannedRepo } from "@/lib/types/repo.types";
import type { WorkflowStep } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
import {
  readGitHubToken,
  writeGitHubToken,
} from "@/shared/utils/storage.utils";

interface ScanState {
  readonly requestKey: string | null;
  readonly repo: ScannedRepo | null;
  readonly error: string | null;
  readonly errorCode: LibErrorCode | null;
}

export interface UseFileReviewPageResult {
  repo: ScannedRepo | null;
  isDemoMode: boolean;
  isLoading: boolean;
  error: string | null;
  errorCode: LibErrorCode | null;
  requestedRepoUrl: string | null;
  handleContinue: () => void;
  handleChangeRepo: () => void;
  handleRetryWithToken: (token: string, sessionOnly: boolean) => void;
  handleStepClick: (step: WorkflowStep) => void;
}

export const useFileReviewPage = (): UseFileReviewPageResult => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = searchParams.get("mode");
  const repoParam = searchParams.get("repo")?.trim() || null;
  const shouldScanLive = Boolean(repoParam) && mode !== "demo";

  const [retryNonce, setRetryNonce] = useState(0);
  const currentRequestKey =
    shouldScanLive && repoParam ? `${repoParam}::${retryNonce}` : null;

  const [scanState, setScanState] = useState<ScanState>({
    requestKey: null,
    repo: null,
    error: null,
    errorCode: null,
  });

  useEffect(() => {
    if (!shouldScanLive || !repoParam || !currentRequestKey) {
      return undefined;
    }

    if (retryNonce === 0) {
      const cached = getCachedScannedRepo(repoParam);
      if (cached) {
        queueMicrotask(() => {
          setScanState({
            requestKey: currentRequestKey,
            repo: cached,
            error: null,
            errorCode: null,
          });
        });
        return undefined;
      }
    }

    const controller = new AbortController();
    const token = readGitHubToken();

    scanGitHubRepo({
      url: repoParam,
      token,
      signal: controller.signal,
    })
      .then((scanned) => {
        if (!controller.signal.aborted) {
          setCachedScannedRepo(repoParam, scanned);
          setScanState({
            requestKey: currentRequestKey,
            repo: scanned,
            error: null,
            errorCode: null,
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
        const errorCode =
          err instanceof PaliwanagLibError ? err.code : null;
        setScanState({
          requestKey: currentRequestKey,
          repo: null,
          error: message,
          errorCode,
        });
      });

    return () => {
      controller.abort();
    };
  }, [shouldScanLive, repoParam, retryNonce, currentRequestKey]);

  const isLoading =
    shouldScanLive && scanState.requestKey !== currentRequestKey;

  const repo = shouldScanLive
    ? scanState.requestKey === currentRequestKey
      ? scanState.repo
      : null
    : DEMO_REPO;

  const error =
    shouldScanLive && scanState.requestKey === currentRequestKey
      ? scanState.error
      : null;

  const errorCode =
    shouldScanLive && scanState.requestKey === currentRequestKey
      ? scanState.errorCode
      : null;

  const handleChangeRepo = useCallback(() => {
    router.push(ROUTE_PATHS.HOME);
  }, [router]);

  const handleRetryWithToken = useCallback(
    (token: string, sessionOnly: boolean) => {
      writeGitHubToken(token, sessionOnly);
      setRetryNonce((prev) => prev + 1);
    },
    [],
  );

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
    errorCode,
    requestedRepoUrl: repoParam,
    handleContinue,
    handleChangeRepo,
    handleRetryWithToken,
    handleStepClick,
  };
};
