"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { HERO_CONSTANTS } from "@/features/LandingPage/Hero/model/constants/heroView.constants";
import type { HeroSubmitPayload } from "@/features/LandingPage/Hero/model/types/heroView.types";
import { validateGitHubRepoUrl } from "@/features/LandingPage/Hero/model/utils/heroView.utils";
import {
  clearAllPaliwanagStorage,
  isGitHubTokenSessionOnly,
  readGitHubToken,
  removeSessionItem,
  removeStorageItem,
  setSessionItem,
  writeGitHubToken,
} from "@/shared/utils/storage.utils";

const tokenListeners = new Set<() => void>();

const notifyTokenListeners = () => {
  tokenListeners.forEach((listener) => listener());
};

const readStoredToken = (): string => {
  if (typeof window === "undefined") {
    return "";
  }

  return readGitHubToken();
};

const readStoredSessionOnly = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  return isGitHubTokenSessionOnly();
};

const subscribeToken = (onStoreChange: () => void): (() => void) => {
  tokenListeners.add(onStoreChange);

  if (typeof window === "undefined") {
    return () => {
      tokenListeners.delete(onStoreChange);
    };
  }

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT
    ) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);

  return () => {
    tokenListeners.delete(onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
};

export interface UseHeroRepoFormOptions {
  onScan?: (payload: HeroSubmitPayload) => void;
  onTryDemo?: () => void;
}

export interface UseHeroRepoFormResult {
  repoUrl: string;
  urlError: string | null;
  submittedPayload: HeroSubmitPayload | null;
  token: string;
  isSessionOnly: boolean;
  isTokenAccordionOpen: boolean;
  isTokenVisible: boolean;
  handleUrlChange: (nextUrl: string) => void;
  handleTokenChange: (nextToken: string) => void;
  handleClearToken: () => void;
  toggleSessionOnly: () => void;
  handleEndSession: () => void;
  toggleTokenAccordion: () => void;
  toggleTokenVisibility: () => void;
  handleSubmit: (
    event: Pick<FormEvent<HTMLFormElement>, "preventDefault">,
  ) => HeroSubmitPayload | null;
  handleTryDemo: () => void;
}

export const useHeroRepoForm = (
  options: UseHeroRepoFormOptions = {},
): UseHeroRepoFormResult => {
  const { onScan, onTryDemo } = options;

  const [repoUrl, setRepoUrl] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [submittedPayload, setSubmittedPayload] =
    useState<HeroSubmitPayload | null>(null);
  const [isTokenAccordionOpen, setIsTokenAccordionOpen] = useState(false);
  const [isTokenVisible, setIsTokenVisible] = useState(false);
  const [memoryToken, setMemoryToken] = useState<string | null>(null);

  const storedToken = useSyncExternalStore(
    subscribeToken,
    readStoredToken,
    () => "",
  );
  const isSessionOnly = useSyncExternalStore(
    subscribeToken,
    readStoredSessionOnly,
    () => false,
  );

  const token = memoryToken ?? storedToken;

  const handleUrlChange = useCallback((nextUrl: string) => {
    setRepoUrl(nextUrl);
    setUrlError(null);
  }, []);

  const handleTokenChange = useCallback(
    (nextToken: string) => {
      const persisted = writeGitHubToken(nextToken, isSessionOnly);
      setMemoryToken(persisted ? null : nextToken);
      notifyTokenListeners();
    },
    [isSessionOnly],
  );

  const handleClearToken = useCallback(() => {
    removeSessionItem(HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT);
    const removed = removeStorageItem(HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT);
    setMemoryToken(removed ? null : "");
    setIsTokenVisible(false);
    notifyTokenListeners();
  }, []);

  const toggleSessionOnly = useCallback(() => {
    const nextSessionOnly = !isSessionOnly;
    if (nextSessionOnly) {
      setSessionItem("paliwanag_github_pat_session_only", "1");
    } else {
      removeSessionItem("paliwanag_github_pat_session_only");
      removeStorageItem("paliwanag_github_pat_session_only");
    }
    if (token.trim()) {
      const persisted = writeGitHubToken(token, nextSessionOnly);
      setMemoryToken(persisted ? null : token);
    }
    notifyTokenListeners();
  }, [isSessionOnly, token]);

  const handleEndSession = useCallback(() => {
    clearAllPaliwanagStorage();
    setMemoryToken(null);
    setIsTokenVisible(false);
    notifyTokenListeners();
  }, []);

  const toggleTokenAccordion = useCallback(() => {
    setIsTokenAccordionOpen((prev) => !prev);
  }, []);

  const toggleTokenVisibility = useCallback(() => {
    setIsTokenVisible((prev) => !prev);
  }, []);

  const handleSubmit = useCallback(
    (
      event: Pick<FormEvent<HTMLFormElement>, "preventDefault">,
    ): HeroSubmitPayload | null => {
      event.preventDefault();

      const validation = validateGitHubRepoUrl(repoUrl);
      if (!validation.isValid) {
        setUrlError(validation.error);
        setSubmittedPayload(null);
        return null;
      }

      const payload: HeroSubmitPayload = {
        repo: validation.parsed,
        token: token.trim() || null,
      };

      setUrlError(null);
      setSubmittedPayload(payload);
      onScan?.(payload);
      return payload;
    },
    [repoUrl, token, onScan],
  );

  const handleTryDemo = useCallback(() => {
    setRepoUrl(HERO_CONSTANTS.TOP_ROW.DEMO_REPO_URL);
    setUrlError(null);
    onTryDemo?.();
  }, [onTryDemo]);

  return {
    repoUrl,
    urlError,
    submittedPayload,
    token,
    isSessionOnly,
    isTokenAccordionOpen,
    isTokenVisible,
    handleUrlChange,
    handleTokenChange,
    handleClearToken,
    toggleSessionOnly,
    handleEndSession,
    toggleTokenAccordion,
    toggleTokenVisibility,
    handleSubmit,
    handleTryDemo,
  };
};
