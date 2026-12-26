"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { HERO_CONSTANTS } from "@/features/LandingPage/Hero/model/constants/heroView.constants";
import type { HeroSubmitPayload } from "@/features/LandingPage/Hero/model/types/heroView.types";
import { validateGitHubRepoUrl } from "@/features/LandingPage/Hero/model/utils/heroView.utils";
import {
  getStorageItem,
  removeStorageItem,
  setStorageItem,
} from "@/shared/utils/storage.utils";

const tokenListeners = new Set<() => void>();

const notifyTokenListeners = () => {
  tokenListeners.forEach((listener) => listener());
};

const readStoredToken = (): string => {
  if (typeof window === "undefined") {
    return "";
  }

  return getStorageItem(HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT) ?? "";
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
  isTokenAccordionOpen: boolean;
  isTokenVisible: boolean;
  handleUrlChange: (nextUrl: string) => void;
  handleTokenChange: (nextToken: string) => void;
  handleClearToken: () => void;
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

  const token = memoryToken ?? storedToken;

  const handleUrlChange = useCallback((nextUrl: string) => {
    setRepoUrl(nextUrl);
    setUrlError(null);
  }, []);

  const handleTokenChange = useCallback((nextToken: string) => {
    const trimmed = nextToken.trim();
    const persisted = trimmed
      ? setStorageItem(HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT, nextToken)
      : removeStorageItem(HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT);

    setMemoryToken(persisted ? null : nextToken);
    notifyTokenListeners();
  }, []);

  const handleClearToken = useCallback(() => {
    const removed = removeStorageItem(HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT);
    setMemoryToken(removed ? null : "");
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
    isTokenAccordionOpen,
    isTokenVisible,
    handleUrlChange,
    handleTokenChange,
    handleClearToken,
    toggleTokenAccordion,
    toggleTokenVisibility,
    handleSubmit,
    handleTryDemo,
  };
};
