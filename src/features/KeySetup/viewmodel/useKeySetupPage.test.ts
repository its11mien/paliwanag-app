import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
import { useKeySetupPage } from "./useKeySetupPage";

const mockPush = vi.fn();
let mockParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useSearchParams: () => mockParams,
}));

describe("useKeySetupPage", () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockParams = new URLSearchParams();
  });

  it("uses DEMO_REPO in demo mode and navigates cleanly on step clicks and generate", () => {
    mockParams = new URLSearchParams("mode=demo");

    const { result } = renderHook(() => useKeySetupPage());

    expect(result.current.repo).toEqual(DEMO_REPO);

    act(() => {
      result.current.handleStepClick("repo");
    });
    expect(mockPush).toHaveBeenCalledWith(ROUTE_PATHS.HOME);

    act(() => {
      result.current.handleStepClick("files");
    });
    expect(mockPush).toHaveBeenCalledWith(ROUTE_PATHS.FILES_DEMO);

    act(() => {
      result.current.handleGenerate({
        provider: "gemini",
        apiKey: "",
        isSampleMode: true,
      });
    });
    expect(mockPush).toHaveBeenCalledWith(
      `${ROUTE_PATHS.NOTES}?provider=gemini&mode=demo`,
    );
  });

  it("parses a live ?repo= query param and preserves it when navigating", () => {
    const repoUrl = "https://github.com/vercel/next.js";
    mockParams = new URLSearchParams(`repo=${encodeURIComponent(repoUrl)}`);

    const { result } = renderHook(() => useKeySetupPage());

    expect(result.current.repo.owner).toBe("vercel");
    expect(result.current.repo.name).toBe("next.js");
    expect(result.current.repo.source).toBe("live");

    act(() => {
      result.current.handleStepClick("files");
    });
    expect(mockPush).toHaveBeenCalledWith(
      `${ROUTE_PATHS.FILES}?repo=${encodeURIComponent(repoUrl)}`,
    );

    act(() => {
      result.current.handleGenerate({
        provider: "openai",
        apiKey: "test-placeholder",
        isSampleMode: false,
      });
    });
    expect(mockPush).toHaveBeenCalledWith(
      `${ROUTE_PATHS.NOTES}?provider=openai&repo=${encodeURIComponent(repoUrl)}`,
    );
  });
});
