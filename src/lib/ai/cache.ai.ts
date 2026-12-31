import type { AiProvider } from "@/lib/types/byok.types";
import type { GeneratedNotes } from "@/lib/types/notes.types";

const NOTES_CACHE_PREFIX = "paliwanag_notes_cache::";
const REQUIRED_SECTION_KEYS = new Set([
  "overview",
  "stack",
  "data_flow",
  "trade_offs",
]);

const memoryNotesCache = new Map<string, GeneratedNotes>();

export interface NotesCacheKeyParams {
  readonly repoFullName: string;
  readonly commitSha?: string | null;
  readonly provider: AiProvider;
  readonly model: string;
  readonly promptVersion: string;
  readonly sentPayload: string;
}

/**
 * Deterministic, synchronous dual-32-bit FNV-1a hash of the sent prompt payload.
 * Never includes API keys.
 */
export const hashPayloadText = (input: string): string => {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0)
    .toString(16)
    .padStart(8, "0")}`;
};

export const buildNotesCacheKey = ({
  repoFullName,
  commitSha,
  provider,
  model,
  promptVersion,
  sentPayload,
}: NotesCacheKeyParams): string => {
  const normalizedRepo = repoFullName.trim().toLowerCase();
  const normalizedSha = (commitSha?.trim() || "head").toLowerCase();
  const normalizedModel = model.trim().toLowerCase();
  const payloadHash = hashPayloadText(sentPayload);
  return `${NOTES_CACHE_PREFIX}${normalizedRepo}::${normalizedSha}::${provider}::${normalizedModel}::${promptVersion}::${payloadHash}`;
};

/**
 * Only cache parsed, validated, complete results (no partial/salvaged notes,
 * all 4 required sections present, and at least one Q&A).
 */
export const isCompleteValidatedNotes = (notes: GeneratedNotes): boolean => {
  if (!notes || notes.partialNote) {
    return false;
  }
  if (!Array.isArray(notes.sections) || !Array.isArray(notes.qas)) {
    return false;
  }
  if (notes.qas.length === 0) {
    return false;
  }
  const presentKeys = new Set(notes.sections.map((section) => section.key));
  for (const requiredKey of REQUIRED_SECTION_KEYS) {
    if (!presentKeys.has(requiredKey as GeneratedNotes["sections"][number]["key"])) {
      return false;
    }
  }
  return true;
};

export const getCachedNotes = (
  params: NotesCacheKeyParams,
): GeneratedNotes | null => {
  const key = buildNotesCacheKey(params);
  const inMemory = memoryNotesCache.get(key);
  if (inMemory) {
    return inMemory;
  }

  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as GeneratedNotes;
    if (isCompleteValidatedNotes(parsed)) {
      memoryNotesCache.set(key, parsed);
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
};

export const setCachedNotes = (
  params: NotesCacheKeyParams,
  notes: GeneratedNotes,
  isPrivate: boolean,
): void => {
  if (!isCompleteValidatedNotes(notes)) {
    return;
  }

  const key = buildNotesCacheKey(params);
  memoryNotesCache.set(key, notes);

  if (typeof window === "undefined") {
    return;
  }

  // Private repo notes must stay in memory only — never persist to browser storage.
  if (isPrivate) {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
    return;
  }

  try {
    window.sessionStorage.setItem(key, JSON.stringify(notes));
  } catch {
    // QuotaExceededError or private browsing — memory cache still holds the entry
  }
};

export const clearNotesCache = (): void => {
  memoryNotesCache.clear();

  if (typeof window === "undefined") {
    return;
  }

  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith(NOTES_CACHE_PREFIX)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }
};
