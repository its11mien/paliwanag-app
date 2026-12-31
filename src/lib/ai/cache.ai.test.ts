import { afterEach, describe, expect, it } from "vitest";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import type { GeneratedNotes } from "@/lib/types/notes.types";
import {
  buildNotesCacheKey,
  clearNotesCache,
  getCachedNotes,
  isCompleteValidatedNotes,
  setCachedNotes,
} from "./cache.ai";

const baseParams = {
  repoFullName: "sample-dev/task-queue",
  commitSha: "abc1234",
  provider: "gemini" as const,
  model: "gemini-3.8-flash",
  promptVersion: "v2",
  sentPayload: "payload-text-v1",
};

describe("cache.ai", () => {
  afterEach(() => {
    clearNotesCache();
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("caches complete public repo notes in sessionStorage and memory, never storing API keys", () => {
    setCachedNotes(baseParams, DEMO_NOTES, false);

    const key = buildNotesCacheKey(baseParams);
    expect(window.sessionStorage.getItem(key)).not.toBeNull();
    expect(window.localStorage.length).toBe(0);

    const hit = getCachedNotes(baseParams);
    expect(hit?.repoFullName).toBe(DEMO_NOTES.repoFullName);

    // Different payload hash misses cache
    expect(
      getCachedNotes({ ...baseParams, sentPayload: "payload-text-v2" }),
    ).toBeNull();
  });

  it("keeps private repo notes strictly in memory and never persists them to browser storage", () => {
    setCachedNotes(baseParams, DEMO_NOTES, true);

    const key = buildNotesCacheKey(baseParams);
    expect(window.sessionStorage.getItem(key)).toBeNull();
    expect(window.localStorage.length).toBe(0);
    expect(getCachedNotes(baseParams)?.repoFullName).toBe(
      DEMO_NOTES.repoFullName,
    );
  });

  it("refuses to cache partial or incomplete notes", () => {
    const partialNotes: GeneratedNotes = {
      ...DEMO_NOTES,
      partialNote: "Partial generation",
    };
    expect(isCompleteValidatedNotes(partialNotes)).toBe(false);
    setCachedNotes(baseParams, partialNotes, false);
    expect(getCachedNotes(baseParams)).toBeNull();

    const missingQas: GeneratedNotes = { ...DEMO_NOTES, qas: [] };
    expect(isCompleteValidatedNotes(missingQas)).toBe(false);
    setCachedNotes(baseParams, missingQas, false);
    expect(getCachedNotes(baseParams)).toBeNull();
  });

  it("clears both memory and sessionStorage entries on clearNotesCache", () => {
    setCachedNotes(baseParams, DEMO_NOTES, false);
    expect(getCachedNotes(baseParams)).not.toBeNull();

    clearNotesCache();
    expect(getCachedNotes(baseParams)).toBeNull();
    expect(window.sessionStorage.length).toBe(0);
  });
});
