import type { ScannedRepo } from "@/lib/types/repo.types";

const SCAN_CACHE_PREFIX = "paliwanag_scan_cache::";
const memoryCache = new Map<string, ScannedRepo>();

const normalizeCacheKey = (rawUrl: string, ref?: string | null): string => {
  const normalizedUrl = rawUrl
    .trim()
    .replace(/\/+$/, "")
    .replace(/\.git$/i, "")
    .toLowerCase();
  const normalizedRef = (ref?.trim() || "default").toLowerCase();
  return `${SCAN_CACHE_PREFIX}${normalizedUrl}::${normalizedRef}`;
};

export const getCachedScannedRepo = (
  url: string,
  ref?: string | null,
): ScannedRepo | null => {
  const key = normalizeCacheKey(url, ref);
  const inMemory = memoryCache.get(key);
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
    const parsed = JSON.parse(raw) as ScannedRepo;
    if (
      parsed &&
      typeof parsed.owner === "string" &&
      typeof parsed.name === "string" &&
      Array.isArray(parsed.highSignalFiles)
    ) {
      memoryCache.set(key, parsed);
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
};

export const setCachedScannedRepo = (
  url: string,
  repo: ScannedRepo,
  ref?: string | null,
): void => {
  const key = normalizeCacheKey(url, ref);
  memoryCache.set(key, repo);

  if (typeof window === "undefined") {
    return;
  }

  // Private repo contents must stay in memory only — never persist to sessionStorage/localStorage.
  if (repo.isPrivate) {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage access failures
    }
    return;
  }

  try {
    window.sessionStorage.setItem(key, JSON.stringify(repo));
  } catch {
    // QuotaExceededError or private browsing restriction — memory cache still holds it
  }
};

export const clearScannedRepoCache = (): void => {
  memoryCache.clear();

  if (typeof window === "undefined") {
    return;
  }

  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith(SCAN_CACHE_PREFIX)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }
};
