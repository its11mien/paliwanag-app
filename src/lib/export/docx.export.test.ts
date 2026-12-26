import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import {
  buildDocxFilename,
  createNotesDocxBlob,
  downloadNotesAsDocx,
} from "./docx.export";

describe("docx.export", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("formats a clean .docx filename slug", () => {
    expect(buildDocxFilename("sample-dev/task-queue")).toBe(
      "paliwanag-sample-dev-task-queue.docx",
    );
  });

  it("creates a non-empty .docx Blob and triggers a browser download", async () => {
    const blob = await createNotesDocxBlob(DEMO_NOTES);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.size).toBeGreaterThan(0);

    const createObjectURL = vi.fn(() => "blob:paliwanag-docx");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      writable: true,
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      writable: true,
      configurable: true,
      value: revokeObjectURL,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    const filename = await downloadNotesAsDocx(DEMO_NOTES);

    expect(filename).toBe("paliwanag-sample-dev-task-queue.docx");
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:paliwanag-docx");
  });
});
