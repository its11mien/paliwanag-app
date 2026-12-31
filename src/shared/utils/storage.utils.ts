import { clearNotesCache } from "@/lib/ai/cache.ai";
import { clearScannedRepoCache } from "@/lib/github/cache.github";
import { STORAGE_KEYS } from "@/shared/constants/storage.constants";

export const getStorageItem = (key: string): string | null => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const setStorageItem = (key: string, value: string): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

export const removeStorageItem = (key: string): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
};

export const getSessionItem = (key: string): string | null => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

export const setSessionItem = (key: string, value: string): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.sessionStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

export const removeSessionItem = (key: string): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.sessionStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
};

export const readGitHubToken = (): string =>
  getSessionItem(STORAGE_KEYS.GITHUB_PAT) ??
  getStorageItem(STORAGE_KEYS.GITHUB_PAT) ??
  "";

export const isGitHubTokenSessionOnly = (): boolean =>
  getSessionItem(STORAGE_KEYS.GITHUB_PAT_SESSION_ONLY) === "1" ||
  getStorageItem(STORAGE_KEYS.GITHUB_PAT_SESSION_ONLY) === "1";

export const writeGitHubToken = (
  token: string,
  sessionOnly: boolean,
): boolean => {
  const trimmed = token.trim();
  if (!trimmed) {
    removeSessionItem(STORAGE_KEYS.GITHUB_PAT);
    removeStorageItem(STORAGE_KEYS.GITHUB_PAT);
    return true;
  }

  if (sessionOnly) {
    removeStorageItem(STORAGE_KEYS.GITHUB_PAT);
    setSessionItem(STORAGE_KEYS.GITHUB_PAT_SESSION_ONLY, "1");
    return setSessionItem(STORAGE_KEYS.GITHUB_PAT, token);
  }

  removeSessionItem(STORAGE_KEYS.GITHUB_PAT);
  removeSessionItem(STORAGE_KEYS.GITHUB_PAT_SESSION_ONLY);
  removeStorageItem(STORAGE_KEYS.GITHUB_PAT_SESSION_ONLY);
  return setStorageItem(STORAGE_KEYS.GITHUB_PAT, token);
};

export const clearAllPaliwanagStorage = (): void => {
  clearScannedRepoCache();
  clearNotesCache();

  if (typeof window === "undefined") {
    return;
  }

  const clearStore = (store: Storage) => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        if (key?.startsWith("paliwanag")) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => store.removeItem(key));
    } catch {
      // Ignore storage access errors
    }
  };

  clearStore(window.localStorage);
  clearStore(window.sessionStorage);
};
