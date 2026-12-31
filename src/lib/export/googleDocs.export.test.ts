import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import {
  buildGoogleDocsHtml,
  buildPlainTextNotes,
  copyNotesForGoogleDocs,
  EXPORT_ATTRIBUTION_FOOTER,
} from "./googleDocs.export";

describe("googleDocs.export", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("builds rich HTML and plain text with all sections, File Map, Q&As, and attribution footer", () => {
    const html = buildGoogleDocsHtml(DEMO_NOTES, DEMO_REPO.highSignalFiles);
    const plain = buildPlainTextNotes(DEMO_NOTES, DEMO_REPO.highSignalFiles);

    expect(html).toContain("sample-dev/task-queue");
    expect(html).toContain("PostgreSQL as the job queue");
    expect(html).toContain("File Map");
    expect(html).toContain("Top 10 Interview Q&amp;As");
    expect(html).toContain(EXPORT_ATTRIBUTION_FOOTER);

    expect(plain).toContain("How are duplicates avoided?");
    expect(plain).toContain("File Map");
    expect(plain).toContain(EXPORT_ATTRIBUTION_FOOTER);
  });

  it("copies via ClipboardItem when available and falls back to writeText", async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, "clipboard", {
      writable: true,
      configurable: true,
      value: { write, writeText },
    });

    const originalClipboardItem = globalThis.ClipboardItem;
    class MockClipboardItem {
      readonly items: Record<string, Blob>;
      constructor(items: Record<string, Blob>) {
        this.items = items;
      }
    }
    // @ts-expect-error minimal ClipboardItem mock for jsdom
    globalThis.ClipboardItem = MockClipboardItem;

    await copyNotesForGoogleDocs(DEMO_NOTES);
    expect(write).toHaveBeenCalledTimes(1);

    // @ts-expect-error simulate browser without ClipboardItem
    globalThis.ClipboardItem = undefined;
    await copyNotesForGoogleDocs(DEMO_NOTES);
    expect(writeText).toHaveBeenCalledTimes(1);

    globalThis.ClipboardItem = originalClipboardItem;
  });

  it("renders minimal notes without optional sections cleanly", () => {
    const minimalNotes = {
      repoFullName: "minimal/repo",
      generatedAt: "2026-12-28T00:00:00.000Z",
      provider: "openai" as const,
      source: "live" as const,
      sections: [
        {
          key: "overview" as const,
          title: "Overview",
          summary: "",
          items: [
            {
              title: "Core Idea",
              detail: "Simple service.",
              tag: "inferred" as const,
            },
          ],
        },
      ],
      qas: [
        {
          id: "q1",
          question: "Why?",
          answer: "Because.",
          tag: "inferred" as const,
        },
      ],
    };

    const html = buildGoogleDocsHtml(minimalNotes);
    const plain = buildPlainTextNotes(minimalNotes);

    expect(html).toContain("minimal/repo");
    expect(html).toContain("Inferred");
    expect(plain).toContain("minimal/repo");
    expect(plain).toContain("Why?");
  });
});
