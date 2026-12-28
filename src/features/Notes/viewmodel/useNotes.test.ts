import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNotes } from "@/features/Notes/viewmodel/useNotes";
import { DEMO_NOTES } from "@/lib/demo/note.demo";

describe("useNotes", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("persists practice-mode mastered and review-again state per repo and commit in localStorage", () => {
    const { result, unmount } = renderHook(() => useNotes(DEMO_NOTES));

    act(() => {
      result.current.togglePracticeMode();
      result.current.toggleMasteredQA(0);
      result.current.toggleReviewAgainQA(1);
    });

    expect(result.current.practiceMode).toBe(true);
    expect(result.current.masteredQAs.has(0)).toBe(true);
    expect(result.current.reviewAgainQAs.has(1)).toBe(true);

    // Toggle off and switch mutual exclusion
    act(() => {
      result.current.toggleMasteredQA(1);
      result.current.toggleReviewAgainQA(0);
    });
    expect(result.current.masteredQAs.has(1)).toBe(true);
    expect(result.current.reviewAgainQAs.has(1)).toBe(false);
    expect(result.current.reviewAgainQAs.has(0)).toBe(true);
    expect(result.current.masteredQAs.has(0)).toBe(false);

    act(() => {
      result.current.toggleMasteredQA(1);
      result.current.toggleReviewAgainQA(0);
    });
    expect(result.current.masteredQAs.size).toBe(0);
    expect(result.current.reviewAgainQAs.size).toBe(0);

    act(() => {
      result.current.toggleMasteredQA(0);
      result.current.toggleReviewAgainQA(1);
    });

    unmount();

    const { result: reloaded } = renderHook(() => useNotes(DEMO_NOTES));
    expect(reloaded.current.masteredQAs.has(0)).toBe(true);
    expect(reloaded.current.reviewAgainQAs.has(1)).toBe(true);

    const storageKey = `paliwanag_practice_${DEMO_NOTES.repoFullName}_${DEMO_NOTES.commitSha ?? "head"}`;
    expect(window.localStorage.getItem(storageKey)).toContain("0");
  });

  it("handles malformed persisted practice JSON, section toggles, and QA reveal/filter", () => {
    const storageKey = `paliwanag_practice_${DEMO_NOTES.repoFullName}_${DEMO_NOTES.commitSha ?? "head"}`;
    window.localStorage.setItem(storageKey, "{bad-json");

    const { result } = renderHook(() => useNotes(DEMO_NOTES));
    expect(result.current.masteredQAs.size).toBe(0);

    act(() => {
      result.current.toggleSection("stack");
      result.current.toggleFilterMissedOnly();
      result.current.toggleRevealQA(0);
    });

    expect(result.current.expandedSections.stack).toBe(false);
    expect(result.current.allExpanded).toBe(false);
    expect(result.current.filterMissedOnly).toBe(true);
    expect(result.current.revealedQAs.has(0)).toBe(true);

    act(() => {
      result.current.toggleRevealQA(0);
      result.current.toggleExpandAll();
      result.current.selectSection("data-flow");
    });

    expect(result.current.revealedQAs.has(0)).toBe(false);
    expect(result.current.allExpanded).toBe(true);
    expect(result.current.activeSection).toBe("data-flow");

    act(() => {
      result.current.toggleExpandAll();
    });
    expect(result.current.allExpanded).toBe(false);
  });

  it("selects and clears evidence for the right-hand evidence panel", () => {
    const { result } = renderHook(() => useNotes(DEMO_NOTES));

    expect(result.current.selectedEvidence).toBeNull();

    act(() => {
      result.current.selectEvidence({
        title: "Atomic claim",
        tag: "found_in_code",
        fileRef: "src/queue/worker.ts",
      });
    });

    expect(result.current.selectedEvidence?.fileRef).toBe("src/queue/worker.ts");

    act(() => {
      result.current.selectEvidence(null);
    });

    expect(result.current.selectedEvidence).toBeNull();
  });
});
