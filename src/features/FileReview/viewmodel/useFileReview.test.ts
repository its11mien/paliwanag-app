import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { useFileReview } from "./useFileReview";

describe("useFileReview", () => {
  it("computes derived repo stats and token budget string from ScannedRepo", () => {
    const { result } = renderHook(() => useFileReview(DEMO_REPO));

    expect(result.current.totalFound).toBe(
      result.current.selectedCount + result.current.excludedCount,
    );
    expect(result.current.totalFound).toBe(DEMO_REPO.totalFilesScanned);
    expect(result.current.selectedCount).toBe(DEMO_REPO.highSignalFiles.length);
    expect(result.current.excludedCount).toBe(464);
    expect(result.current.budgetPercent).toBe(4);
    expect(result.current.formattedTokenBudget).toBe("1,718 / 48,000");
    expect(result.current.expandedFilePath).toBeNull();
    expect(result.current.isExcludedOpen).toBe(false);
  });

  it("expands and collapses individual selected file rows", () => {
    const { result } = renderHook(() => useFileReview(DEMO_REPO));

    act(() => {
      result.current.toggleFile("src/queue/worker.ts");
    });
    expect(result.current.expandedFilePath).toBe("src/queue/worker.ts");

    act(() => {
      result.current.toggleFile("README.md");
    });
    expect(result.current.expandedFilePath).toBe("README.md");

    act(() => {
      result.current.toggleFile("README.md");
    });
    expect(result.current.expandedFilePath).toBeNull();
  });

  it("toggles the excluded noise accordion open and closed", () => {
    const { result } = renderHook(() => useFileReview(DEMO_REPO));

    act(() => {
      result.current.toggleExcluded();
    });
    expect(result.current.isExcludedOpen).toBe(true);

    act(() => {
      result.current.toggleExcluded();
    });
    expect(result.current.isExcludedOpen).toBe(false);
  });
});
