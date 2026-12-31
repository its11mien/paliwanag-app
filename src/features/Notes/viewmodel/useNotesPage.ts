"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { generateInterviewNotes } from "@/lib/ai/client.ai";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import {
  getCachedScannedRepo,
  setCachedScannedRepo,
} from "@/lib/github/cache.github";
import { scanGitHubRepo } from "@/lib/github/client.github";
import type { AiProvider } from "@/lib/types/byok.types";
import type { GeneratedNotes } from "@/lib/types/notes.types";
import type { ScannedRepo } from "@/lib/types/repo.types";
import type { WorkflowStep } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
import {
  getStorageItem,
  readGitHubToken,
} from "@/shared/utils/storage.utils";

const PROVIDER_STORAGE_KEYS: Record<AiProvider, string> = {
  openai: "paliwanag_ai_key_openai",
  anthropic: "paliwanag_ai_key_anthropic",
  gemini: "paliwanag_ai_key_gemini",
};

const isAiProvider = (value: string | null): value is AiProvider =>
  value === "openai" || value === "anthropic" || value === "gemini";

interface LiveGenerationState {
  readonly requestKey: string | null;
  readonly repo: ScannedRepo | null;
  readonly notes: GeneratedNotes | null;
  readonly error: string | null;
}

export interface UseNotesPageResult {
  repo: ScannedRepo | null;
  notes: GeneratedNotes | null;
  isDemoMode: boolean;
  isLoading: boolean;
  generationStepIndex: number;
  error: string | null;
  handleStepClick: (step: WorkflowStep) => void;
  handleBackToKey: () => void;
  handleRegenerate: () => void;
}

export const useNotesPage = (): UseNotesPageResult => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = searchParams.get("mode");
  const repoParam = searchParams.get("repo")?.trim() || null;
  const providerParam = searchParams.get("provider");
  const provider: AiProvider = isAiProvider(providerParam)
    ? providerParam
    : "gemini";

  const [regenerateNonce, setRegenerateNonce] = useState(0);
  const shouldRunLive = Boolean(repoParam) && mode !== "demo";
  const requestKey = shouldRunLive
    ? `${provider}:${repoParam}:${regenerateNonce}`
    : null;

  const [liveState, setLiveState] = useState<LiveGenerationState>({
    requestKey: null,
    repo: null,
    notes: null,
    error: null,
  });
  const [generationStepIndex, setGenerationStepIndex] = useState(0);

  useEffect(() => {
    if (!shouldRunLive || !repoParam || !requestKey) {
      return undefined;
    }

    const controller = new AbortController();
    const githubToken = readGitHubToken();
    const apiKey = getStorageItem(PROVIDER_STORAGE_KEYS[provider]) ?? "";

    const run = async () => {
      setGenerationStepIndex(0);
      let scannedRepo = getCachedScannedRepo(repoParam);
      if (!scannedRepo) {
        scannedRepo = await scanGitHubRepo({
          url: repoParam,
          token: githubToken,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setCachedScannedRepo(repoParam, scannedRepo);
        }
      }

      if (controller.signal.aborted) {
        return;
      }

      setGenerationStepIndex(1);
      const generated = await generateInterviewNotes({
        repo: scannedRepo,
        provider,
        apiKey,
        signal: controller.signal,
        bypassCache: regenerateNonce > 0,
      });

      if (!controller.signal.aborted) {
        setGenerationStepIndex(2);
        setLiveState({
          requestKey,
          repo: scannedRepo,
          notes: generated,
          error: null,
        });
      }
    };

    run().catch((err: unknown) => {
      if (controller.signal.aborted) {
        return;
      }

      const message =
        err instanceof Error && err.message
          ? err.message
          : "Failed to generate interview notes.";
      setLiveState({
        requestKey,
        repo: null,
        notes: null,
        error: message,
      });
    });

    return () => {
      controller.abort();
    };
  }, [shouldRunLive, repoParam, provider, requestKey, regenerateNonce]);

  const isLoading = Boolean(requestKey) && liveState.requestKey !== requestKey;
  const repo = shouldRunLive
    ? liveState.requestKey === requestKey
      ? liveState.repo
      : null
    : DEMO_REPO;
  const notes = shouldRunLive
    ? liveState.requestKey === requestKey
      ? liveState.notes
      : null
    : DEMO_NOTES;
  const error =
    shouldRunLive && liveState.requestKey === requestKey
      ? liveState.error
      : null;

  const buildQuery = useCallback((): string => {
    if (mode === "demo") {
      return "?mode=demo";
    }
    return repoParam ? `?repo=${encodeURIComponent(repoParam)}` : "";
  }, [mode, repoParam]);

  const handleBackToKey = useCallback(() => {
    router.push(`${ROUTE_PATHS.KEY}${buildQuery()}`);
  }, [router, buildQuery]);

  const handleStepClick = useCallback(
    (step: WorkflowStep) => {
      if (step === "repo") {
        router.push(ROUTE_PATHS.HOME);
      } else if (step === "files") {
        router.push(`${ROUTE_PATHS.FILES}${buildQuery()}`);
      } else if (step === "key") {
        router.push(`${ROUTE_PATHS.KEY}${buildQuery()}`);
      }
    },
    [router, buildQuery],
  );

  const handleRegenerate = useCallback(() => {
    setRegenerateNonce((prev) => prev + 1);
  }, []);

  return {
    repo,
    notes,
    isDemoMode: mode === "demo",
    isLoading,
    generationStepIndex,
    error,
    handleStepClick,
    handleBackToKey,
    handleRegenerate,
  };
};
