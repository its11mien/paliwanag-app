"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { generateInterviewNotes } from "@/lib/ai/client.ai";
import { getProviderModelConfig } from "@/lib/ai/models.ai";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import {
  getCachedScannedRepo,
  setCachedScannedRepo,
} from "@/lib/github/cache.github";
import { scanGitHubRepo } from "@/lib/github/client.github";
import { PaliwanagLibError } from "@/lib/types/byok.types";
import type { AiErrorKind, AiProvider } from "@/lib/types/byok.types";
import type { GeneratedNotes } from "@/lib/types/notes.types";
import type { ScannedRepo } from "@/lib/types/repo.types";
import type { WorkflowStep } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
import {
  getStorageItem,
  readGitHubToken,
  setStorageItem,
} from "@/shared/utils/storage.utils";

const PROVIDER_STORAGE_KEYS: Record<AiProvider, string> = {
  openai: "paliwanag_ai_key_openai",
  anthropic: "paliwanag_ai_key_anthropic",
  gemini: "paliwanag_ai_key_gemini",
};

const ALL_PROVIDERS: readonly AiProvider[] = ["gemini", "openai", "anthropic"];

const isAiProvider = (value: string | null): value is AiProvider =>
  value === "openai" || value === "anthropic" || value === "gemini";

export interface NotesErrorInfo {
  readonly kind: AiErrorKind;
  readonly message: string;
  readonly status?: number;
  readonly retryAfterMs?: number;
  readonly provider: AiProvider;
  readonly model: string;
}

export interface AttemptProgressInfo {
  readonly attempt: number;
  readonly maxAttempts: number;
}

interface LiveGenerationState {
  readonly requestKey: string | null;
  readonly repo: ScannedRepo | null;
  readonly notes: GeneratedNotes | null;
  readonly error: string | null;
  readonly errorInfo: NotesErrorInfo | null;
}

export interface UseNotesPageResult {
  repo: ScannedRepo | null;
  notes: GeneratedNotes | null;
  isDemoMode: boolean;
  isLoading: boolean;
  generationStepIndex: number;
  attemptInfo: AttemptProgressInfo | null;
  activeProvider: AiProvider;
  activeModelOverride: string | null;
  error: string | null;
  errorInfo: NotesErrorInfo | null;
  storedProviders: readonly AiProvider[];
  handleStepClick: (step: WorkflowStep) => void;
  handleBackToKey: () => void;
  handleRegenerate: () => void;
  handleRetry: () => void;
  handleTryFallbackModel: () => void;
  handleSwitchProvider: (nextProvider: AiProvider, apiKeyOverride?: string) => void;
  handleCancelGeneration: () => void;
}

export const useNotesPage = (): UseNotesPageResult => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = searchParams.get("mode");
  const repoParam = searchParams.get("repo")?.trim() || null;
  const providerParam = searchParams.get("provider");
  const initialProvider: AiProvider = isAiProvider(providerParam)
    ? providerParam
    : "gemini";

  const [providerOverride, setProviderOverride] = useState<AiProvider | null>(
    null,
  );
  const [modelOverride, setModelOverride] = useState<string | null>(null);
  const [runNonce, setRunNonce] = useState(0);
  const [bypassCacheNext, setBypassCacheNext] = useState(false);

  const activeProvider = providerOverride ?? initialProvider;
  const shouldRunLive = Boolean(repoParam) && mode !== "demo";
  const requestKey = shouldRunLive
    ? `${activeProvider}:${modelOverride ?? "primary"}:${repoParam}:${runNonce}`
    : null;

  const [liveState, setLiveState] = useState<LiveGenerationState>({
    requestKey: null,
    repo: null,
    notes: null,
    error: null,
    errorInfo: null,
  });
  const [generationStepIndex, setGenerationStepIndex] = useState(0);
  const [attemptInfo, setAttemptInfo] = useState<AttemptProgressInfo | null>(
    null,
  );

  // Retain scannedRepo across retries / model switches / provider switches (0 GitHub calls)
  const retainedRepoRef = useRef<ScannedRepo | null>(null);
  const activeControllerRef = useRef<AbortController | null>(null);
  const manualCancelControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!shouldRunLive || !repoParam || !requestKey) {
      return undefined;
    }

    const controller = new AbortController();
    activeControllerRef.current = controller;
    let isEffectCleanedUp = false;
    const githubToken = readGitHubToken();
    const apiKey = getStorageItem(PROVIDER_STORAGE_KEYS[activeProvider]) ?? "";
    const resolvedModel =
      modelOverride ?? getProviderModelConfig(activeProvider).primaryModel;

    const run = async () => {
      setGenerationStepIndex(0);
      setAttemptInfo(null);

      let scannedRepo =
        retainedRepoRef.current ?? getCachedScannedRepo(repoParam);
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

      retainedRepoRef.current = scannedRepo;

      if (controller.signal.aborted) {
        return;
      }

      setGenerationStepIndex(1);
      const generated = await generateInterviewNotes({
        repo: scannedRepo,
        provider: activeProvider,
        apiKey,
        signal: controller.signal,
        modelOverride: modelOverride ?? undefined,
        bypassCache: bypassCacheNext,
        onAttempt: (attempt, maxAttempts) => {
          if (!controller.signal.aborted) {
            setAttemptInfo({ attempt, maxAttempts });
          }
        },
      });

      if (!controller.signal.aborted) {
        setGenerationStepIndex(2);
        setAttemptInfo(null);
        setLiveState({
          requestKey,
          repo: scannedRepo,
          notes: generated,
          error: null,
          errorInfo: null,
        });
      }
    };

    run().catch((err: unknown) => {
      // Ignore automatic aborts caused by React StrictMode double-mounts or effect cleanup
      if (isEffectCleanedUp) {
        return;
      }

      const wasManualCancel = manualCancelControllerRef.current === controller;
      if (controller.signal.aborted) {
        if (!wasManualCancel) {
          return;
        }
        manualCancelControllerRef.current = null;
        setAttemptInfo(null);
        setLiveState({
          requestKey,
          repo: retainedRepoRef.current,
          notes: null,
          error: "Note generation was cancelled.",
          errorInfo: {
            kind: "aborted",
            message: "Note generation was cancelled.",
            provider: activeProvider,
            model: resolvedModel,
          },
        });
        return;
      }

      if (
        err instanceof PaliwanagLibError &&
        err.code === "ABORTED" &&
        !wasManualCancel
      ) {
        return;
      }

      setAttemptInfo(null);
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Failed to generate interview notes.";

      const errorInfo: NotesErrorInfo =
        err instanceof PaliwanagLibError
          ? {
              kind: err.errorKind ?? "bad_request",
              message: err.message,
              status: err.status,
              retryAfterMs: err.retryAfterMs,
              provider: err.provider ?? activeProvider,
              model: err.model ?? resolvedModel,
            }
          : {
              kind: "bad_request",
              message,
              provider: activeProvider,
              model: resolvedModel,
            };

      setLiveState({
        requestKey,
        repo: retainedRepoRef.current,
        notes: null,
        error: message,
        errorInfo,
      });
    });

    return () => {
      isEffectCleanedUp = true;
      controller.abort();
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
      }
    };
  }, [
    shouldRunLive,
    repoParam,
    activeProvider,
    modelOverride,
    requestKey,
    bypassCacheNext,
  ]);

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
  const errorInfo =
    shouldRunLive && liveState.requestKey === requestKey
      ? liveState.errorInfo
      : null;

  const storedProviders = ALL_PROVIDERS.filter((provider) =>
    Boolean(getStorageItem(PROVIDER_STORAGE_KEYS[provider])?.trim()),
  );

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
    setBypassCacheNext(true);
    setRunNonce((prev) => prev + 1);
  }, []);

  const handleRetry = useCallback(() => {
    setBypassCacheNext(false);
    setRunNonce((prev) => prev + 1);
  }, []);

  const handleTryFallbackModel = useCallback(() => {
    const fallback = getProviderModelConfig(activeProvider).fallbackModel;
    setModelOverride(fallback);
    setBypassCacheNext(false);
    setRunNonce((prev) => prev + 1);
  }, [activeProvider]);

  const handleSwitchProvider = useCallback(
    (nextProvider: AiProvider, apiKeyOverride?: string) => {
      if (apiKeyOverride?.trim()) {
        setStorageItem(PROVIDER_STORAGE_KEYS[nextProvider], apiKeyOverride.trim());
      }
      setProviderOverride(nextProvider);
      setModelOverride(null);
      setBypassCacheNext(false);
      setRunNonce((prev) => prev + 1);
    },
    [],
  );

  const handleCancelGeneration = useCallback(() => {
    manualCancelControllerRef.current = activeControllerRef.current;
    activeControllerRef.current?.abort();
    handleBackToKey();
  }, [handleBackToKey]);

  return {
    repo,
    notes,
    isDemoMode: mode === "demo",
    isLoading,
    generationStepIndex,
    attemptInfo,
    activeProvider,
    activeModelOverride: modelOverride,
    error,
    errorInfo,
    storedProviders,
    handleStepClick,
    handleBackToKey,
    handleRegenerate,
    handleRetry,
    handleTryFallbackModel,
    handleSwitchProvider,
    handleCancelGeneration,
  };
};
