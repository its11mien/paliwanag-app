import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import * as githubClient from "@/lib/github/client.github";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
import { useFileReviewPage } from "./useFileReviewPage";

const mockPush = vi.fn();
let mockParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useSearchParams: () => mockParams,
}));

vi.mock("@/lib/github/client.github");

describe("useFileReviewPage", () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockParams = new URLSearchParams();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads DEMO_REPO immediately in demo mode and wires navigation handlers", () => {
    mockParams = new URLSearchParams("mode=demo");

    const { result } = renderHook(() => useFileReviewPage());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.repo).toEqual(DEMO_REPO);

    act(() => {
      result.current.handleContinue();
    });
    expect(mockPush).toHaveBeenCalledWith(`${ROUTE_PATHS.KEY}?mode=demo`);

    act(() => {
      result.current.handleChangeRepo();
    });
    expect(mockPush).toHaveBeenCalledWith(ROUTE_PATHS.HOME);

    act(() => {
      result.current.handleStepClick("repo");
    });
    expect(mockPush).toHaveBeenLastCalledWith(ROUTE_PATHS.HOME);
  });

  it("scans a live GitHub repository when ?repo= is provided", async () => {
    const liveRepo = {
      ...DEMO_REPO,
      owner: "vercel",
      name: "next.js",
      source: "live" as const,
    };
    vi.mocked(githubClient.scanGitHubRepo).mockResolvedValue(liveRepo);
    mockParams = new URLSearchParams(
      `repo=${encodeURIComponent("https://github.com/vercel/next.js")}`,
    );

    const { result } = renderHook(() => useFileReviewPage());

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.repo).toEqual(liveRepo);
    expect(result.current.error).toBeNull();
  });

  it("surfaces a readable error when live scanning rejects", async () => {
    vi.mocked(githubClient.scanGitHubRepo).mockRejectedValue(
      new Error("Repository not found"),
    );
    mockParams = new URLSearchParams(
      `repo=${encodeURIComponent("https://github.com/missing/repo")}`,
    );

    const { result } = renderHook(() => useFileReviewPage());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.repo).toBeNull();
    expect(result.current.error).toBe("Repository not found");
  });
});
