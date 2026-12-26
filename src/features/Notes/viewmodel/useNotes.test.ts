import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNotes } from "@/features/Notes/viewmodel/useNotes";
import { DEMO_NOTES } from "@/lib/demo/note.demo";

const copyMock = vi.fn<() => Promise<void>>();
const downloadMock = vi.fn<() => Promise<void>>();

vi.mock("@/lib/export/googleDocs.export", () => ({
  copyNotesForGoogleDocs: () => copyMock(),
}));

vi.mock("@/lib/export/docx.export", () => ({
  downloadNotesAsDocx: () => downloadMock(),
}));

describe("useNotes", () => {
  beforeEach(() => {
    copyMock.mockReset();
    downloadMock.mockReset();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("toggles individual sections and expand/collapse all", () => {
    const { result } = renderHook(() => useNotes(DEMO_NOTES));

    expect(result.current.allExpanded).toBe(true);
    expect(result.current.expandedSections.overview).toBe(true);

    act(() => {
      result.current.toggleExpandAll();
    });

    expect(result.current.allExpanded).toBe(false);
    expect(result.current.expandedSections.overview).toBe(false);
    expect(result.current.expandedSections["interview-qas"]).toBe(false);

    act(() => {
      result.current.toggleSection("stack");
    });

    expect(result.current.expandedSections.stack).toBe(true);
    expect(result.current.allExpanded).toBe(false);

    act(() => {
      result.current.toggleExpandAll();
    });

    expect(result.current.allExpanded).toBe(true);
  });

  it("selects a section, expands it, and scrolls into view", () => {
    const scrollIntoView = vi.fn();
    const targetEl = document.createElement("section");
    targetEl.id = "trade-offs";
    targetEl.scrollIntoView = scrollIntoView;
    document.body.appendChild(targetEl);

    const { result } = renderHook(() => useNotes(DEMO_NOTES));

    act(() => {
      result.current.toggleSection("trade-offs");
    });
    expect(result.current.expandedSections["trade-offs"]).toBe(false);

    act(() => {
      result.current.selectSection("trade-offs");
    });

    expect(result.current.activeSection).toBe("trade-offs");
    expect(result.current.expandedSections["trade-offs"]).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });

    document.body.removeChild(targetEl);
  });

  it("manages practice mode, QA reveal, and mastery progress", () => {
    const { result } = renderHook(() => useNotes(DEMO_NOTES));

    act(() => {
      result.current.toggleRevealQA(0);
    });
    expect(result.current.revealedQAs.has(0)).toBe(true);

    act(() => {
      result.current.toggleSection("interview-qas");
    });
    expect(result.current.expandedSections["interview-qas"]).toBe(false);

    act(() => {
      result.current.togglePracticeMode();
    });

    expect(result.current.practiceMode).toBe(true);
    expect(result.current.revealedQAs.size).toBe(0);
    expect(result.current.expandedSections["interview-qas"]).toBe(true);

    act(() => {
      result.current.toggleRevealQA(0);
      result.current.toggleMasteredQA(0);
      result.current.toggleMasteredQA(1);
    });

    expect(result.current.revealedQAs.has(0)).toBe(true);
    expect(result.current.masteredCount).toBe(2);
    expect(result.current.practicePercent).toBe(20);

    act(() => {
      result.current.toggleMasteredQA(1);
      result.current.toggleRevealQA(0);
    });

    expect(result.current.masteredCount).toBe(1);
    expect(result.current.practicePercent).toBe(10);
    expect(result.current.revealedQAs.has(0)).toBe(false);
  });

  it("handles Google Docs clipboard copy success and timeout reset", async () => {
    copyMock.mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useNotes(DEMO_NOTES));

    let copied = false;
    await act(async () => {
      copied = await result.current.handleCopyGoogleDocs();
    });

    expect(copied).toBe(true);
    expect(result.current.copiedGoogleDocs).toBe(true);
    expect(result.current.exportError).toBeNull();

    act(() => {
      vi.advanceTimersByTime(2200);
    });

    expect(result.current.copiedGoogleDocs).toBe(false);
  });

  it("surfaces error messages when copy or docx export fails", async () => {
    copyMock.mockRejectedValueOnce(new Error("Clipboard denied"));
    downloadMock.mockRejectedValueOnce(new Error("Docx builder failed"));

    const { result } = renderHook(() => useNotes(DEMO_NOTES));

    let copyOk = true;
    await act(async () => {
      copyOk = await result.current.handleCopyGoogleDocs();
    });
    expect(copyOk).toBe(false);
    expect(result.current.exportError).toBe("Clipboard denied");

    let docxOk = true;
    await act(async () => {
      docxOk = await result.current.handleDownloadDocx();
    });
    expect(docxOk).toBe(false);
    expect(result.current.isDownloadingDocx).toBe(false);
    expect(result.current.exportError).toBe("Docx builder failed");
  });

  it("handles .docx download success cleanly", async () => {
    downloadMock.mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useNotes(DEMO_NOTES));

    let ok = false;
    await act(async () => {
      ok = await result.current.handleDownloadDocx();
    });

    expect(ok).toBe(true);
    expect(downloadMock).toHaveBeenCalledTimes(1);
    expect(result.current.isDownloadingDocx).toBe(false);
    expect(result.current.exportError).toBeNull();
  });
});
