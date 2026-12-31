import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearNotesCache } from "@/lib/ai/cache.ai";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { clearScannedRepoCache } from "@/lib/github/cache.github";
import { createLibError } from "@/lib/types/byok.types";
import type { ScannedRepo } from "@/lib/types/repo.types";
import { useNotesPage } from "./useNotesPage";

const pushMock = vi.fn();
const searchParamsMap = new Map<string, string>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => ({
    get: (key: string) => searchParamsMap.get(key) ?? null,
  }),
}));

const scanGitHubRepoMock = vi.fn();
vi.mock("@/lib/github/client.github", () => ({
  scanGitHubRepo: (...args: unknown[]) => scanGitHubRepoMock(...args),
}));

const generateInterviewNotesMock = vi.fn();
vi.mock("@/lib/ai/client.ai", () => ({
  generateInterviewNotes: (...args: unknown[]) =>
    generateInterviewNotesMock(...args),
}));

describe("useNotesPage", () => {
  beforeEach(() => {
    pushMock.mockReset();
    scanGitHubRepoMock.mockReset();
    generateInterviewNotesMock.mockReset();
    clearNotesCache();
    clearScannedRepoCache();
    window.sessionStorage.clear();
    window.localStorage.clear();
    searchParamsMap.clear();
  });

  afterEach(() => {
    clearNotesCache();
    clearScannedRepoCache();
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("triggers 0 extra GitHub requests on Retry, Try fallback model, and Switch provider", async () => {
    const liveRepo: ScannedRepo = {
      ...DEMO_REPO,
      owner: "acme",
      name: "orders-api",
      url: "https://github.com/acme/orders-api",
      isPrivate: true,
      source: "live",
    };

    searchParamsMap.set("repo", liveRepo.url);
    searchParamsMap.set("provider", "gemini");
    window.localStorage.setItem("paliwanag_ai_key_gemini", "dummy-gem-key");
    window.localStorage.setItem("paliwanag_ai_key_openai", "dummy-oai-key");

    scanGitHubRepoMock.mockResolvedValueOnce(liveRepo);
    generateInterviewNotesMock
      .mockRejectedValueOnce(
        createLibError({
          code: "AI_PROVIDER_ERROR",
          errorKind: "busy",
          status: 503,
          provider: "gemini",
          model: "gemini-3.8-flash",
          message: "Gemini busy",
          retryable: true,
        }),
      )
      .mockRejectedValueOnce(
        createLibError({
          code: "RATE_LIMITED",
          errorKind: "rate_limit_temp",
          status: 429,
          retryAfterMs: 5_000,
          provider: "gemini",
          model: "gemini-3.5-flash-lite",
          message: "Too many requests",
          retryable: true,
        }),
      )
      .mockResolvedValueOnce({
        ...DEMO_NOTES,
        repoFullName: "acme/orders-api",
        provider: "openai",
        model: "gpt-6.1-terra",
        source: "live",
      });

    const { result } = renderHook(() => useNotesPage());

    await waitFor(() => expect(result.current.errorInfo?.kind).toBe("busy"));
    expect(scanGitHubRepoMock).toHaveBeenCalledTimes(1);
    expect(result.current.repo?.name).toBe("orders-api");
    // Private repo must never touch browser storage
    expect(window.sessionStorage.length).toBe(0);

    // Try fallback model -> 0 additional GitHub requests
    act(() => {
      result.current.handleTryFallbackModel();
    });
    await waitFor(() =>
      expect(result.current.errorInfo?.kind).toBe("rate_limit_temp"),
    );
    expect(scanGitHubRepoMock).toHaveBeenCalledTimes(1);
    expect(generateInterviewNotesMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        provider: "gemini",
        modelOverride: "gemini-3.5-flash-lite",
      }),
    );

    // Switch provider -> 0 additional GitHub requests
    act(() => {
      result.current.handleSwitchProvider("openai");
    });
    await waitFor(() => expect(result.current.notes?.provider).toBe("openai"));
    expect(scanGitHubRepoMock).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.length).toBe(0);
  });
});
