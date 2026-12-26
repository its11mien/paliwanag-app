import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useNotesPage } from "@/features/Notes/viewmodel/useNotesPage";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import type { GeneratedNotes } from "@/lib/types/notes.types";
import type { ScannedRepo } from "@/lib/types/repo.types";

const pushMock = vi.fn();
let currentQuery = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => new URLSearchParams(currentQuery),
}));

const scanGitHubRepoMock = vi.fn<() => Promise<ScannedRepo>>();
vi.mock("@/lib/github/client.github", () => ({
  scanGitHubRepo: () => scanGitHubRepoMock(),
}));

const generateInterviewNotesMock = vi.fn<() => Promise<GeneratedNotes>>();
vi.mock("@/lib/ai/client.ai", () => ({
  generateInterviewNotes: () => generateInterviewNotesMock(),
}));

describe("useNotesPage", () => {
  beforeEach(() => {
    pushMock.mockReset();
    scanGitHubRepoMock.mockReset();
    generateInterviewNotesMock.mockReset();
    currentQuery = "";
    window.localStorage.clear();
  });

  it("returns demo repo and demo notes immediately in demo mode", () => {
    currentQuery = "provider=gemini&mode=demo";

    const { result } = renderHook(() => useNotesPage());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.repo).toBe(DEMO_REPO);
    expect(result.current.notes).toBe(DEMO_NOTES);
    expect(scanGitHubRepoMock).not.toHaveBeenCalled();

    act(() => {
      result.current.handleStepClick("repo");
      result.current.handleStepClick("files");
      result.current.handleStepClick("key");
      result.current.handleBackToKey();
    });

    expect(pushMock).toHaveBeenNthCalledWith(1, "/");
    expect(pushMock).toHaveBeenNthCalledWith(2, "/files?mode=demo");
    expect(pushMock).toHaveBeenNthCalledWith(3, "/key?mode=demo");
    expect(pushMock).toHaveBeenNthCalledWith(4, "/key?mode=demo");
  });

  it("scans repo and generates notes when live repo query param is present", async () => {
    currentQuery =
      "provider=openai&repo=https%3A%2F%2Fgithub.com%2Facme%2Fbilling";
    window.localStorage.setItem(
      "paliwanag_ai_key_openai",
      "test-key-placeholder",
    );

    const liveRepo: ScannedRepo = {
      ...DEMO_REPO,
      owner: "acme",
      name: "billing",
      url: "https://github.com/acme/billing",
      source: "live",
    };
    const liveNotes: GeneratedNotes = {
      ...DEMO_NOTES,
      repoFullName: "acme/billing",
      provider: "openai",
      source: "live",
    };

    scanGitHubRepoMock.mockResolvedValueOnce(liveRepo);
    generateInterviewNotesMock.mockResolvedValueOnce(liveNotes);

    const { result } = renderHook(() => useNotesPage());

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.repo).toEqual(liveRepo);
    expect(result.current.notes).toEqual(liveNotes);

    act(() => {
      result.current.handleStepClick("files");
      result.current.handleBackToKey();
    });

    expect(pushMock).toHaveBeenNthCalledWith(
      1,
      "/files?repo=https%3A%2F%2Fgithub.com%2Facme%2Fbilling",
    );
    expect(pushMock).toHaveBeenNthCalledWith(
      2,
      "/key?repo=https%3A%2F%2Fgithub.com%2Facme%2Fbilling",
    );
  });

  it("captures errors cleanly when live generation fails", async () => {
    currentQuery =
      "provider=anthropic&repo=https%3A%2F%2Fgithub.com%2Facme%2Fbroken";
    scanGitHubRepoMock.mockRejectedValueOnce(new Error("Repository not found"));

    const { result } = renderHook(() => useNotesPage());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBe("Repository not found");
    expect(result.current.repo).toBeNull();
    expect(result.current.notes).toBeNull();
  });
});
