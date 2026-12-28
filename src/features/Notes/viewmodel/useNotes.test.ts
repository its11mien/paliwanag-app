import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useNotes } from "@/features/Notes/viewmodel/useNotes";
import { DEMO_NOTES } from "@/lib/demo/note.demo";

describe("useNotes", () => {
  beforeEach(() => {
    window.localStorage.clear();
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

    unmount();

    const { result: reloaded } = renderHook(() => useNotes(DEMO_NOTES));
    expect(reloaded.current.masteredQAs.has(0)).toBe(true);
    expect(reloaded.current.reviewAgainQAs.has(1)).toBe(true);

    const storageKey = `paliwanag_practice_${DEMO_NOTES.repoFullName}_${DEMO_NOTES.commitSha ?? "head"}`;
    expect(window.localStorage.getItem(storageKey)).toContain("0");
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
