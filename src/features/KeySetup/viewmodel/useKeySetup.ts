"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import {
  getProviderApiKeyWarning,
  KEY_SETUP_CONSTANTS,
  PROVIDER_STORAGE_KEYS,
  validateProviderApiKey,
} from "@/features/KeySetup/model/constants/keySetupView.constants";
import type {
  AIProviderId,
  AIProviderOption,
  KeySetupGeneratePayload,
} from "@/features/KeySetup/model/types/keySetupView.types";
import { buildMcpPack } from "@/lib/export/mcpPack.export";
import type { ScannedRepo } from "@/lib/types/repo.types";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import {
  getStorageItem,
  removeStorageItem,
  setStorageItem,
} from "@/shared/utils/storage.utils";

const keyListeners = new Set<() => void>();

const notifyKeyListeners = () => {
  keyListeners.forEach((listener) => listener());
};

const readStoredProviderKey = (provider: AIProviderId): string => {
  if (typeof window === "undefined") {
    return "";
  }

  return getStorageItem(PROVIDER_STORAGE_KEYS[provider]) ?? "";
};

const subscribeKeys = (onStoreChange: () => void): (() => void) => {
  keyListeners.add(onStoreChange);

  if (typeof window === "undefined") {
    return () => {
      keyListeners.delete(onStoreChange);
    };
  }

  const allKeyNames = new Set(Object.values(PROVIDER_STORAGE_KEYS));
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || allKeyNames.has(event.key)) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);

  return () => {
    keyListeners.delete(onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
};

export interface UseKeySetupOptions {
  readonly repo: ScannedRepo;
  readonly isDemoMode?: boolean;
  readonly onGenerate?: (payload: KeySetupGeneratePayload) => void;
  readonly onJoinWaitlist?: () => void;
}

export interface UseKeySetupResult {
  selectedProvider: AIProviderId;
  activeProviderOption: AIProviderOption;
  apiKey: string;
  showKey: boolean;
  keyError: string | null;
  keyWarning: string | null;
  isSampleMode: boolean;
  canGenerate: boolean;
  copiedPrompt: boolean;
  waitlistJoined: boolean;
  selectProvider: (provider: AIProviderId) => void;
  handleApiKeyChange: (nextKey: string) => void;
  toggleShowKey: () => void;
  clearStoredKey: () => void;
  handleGenerate: () => KeySetupGeneratePayload | null;
  handleCopyPromptPack: () => Promise<boolean>;
  handleJoinWaitlist: () => void;
}

export const useKeySetup = ({
  repo,
  isDemoMode = false,
  onGenerate,
  onJoinWaitlist,
}: UseKeySetupOptions): UseKeySetupResult => {
  const [selectedProvider, setSelectedProvider] = useState<AIProviderId>(
    KEY_SETUP_CONSTANTS.DEFAULT_PROVIDER,
  );
  const [showKey, setShowKey] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [waitlistJoined, setWaitlistJoined] = useState(false);
  const [memoryKeys, setMemoryKeys] = useState<Partial<Record<AIProviderId, string>>>({});

  const storedKey = useSyncExternalStore(
    subscribeKeys,
    () => readStoredProviderKey(selectedProvider),
    () => "",
  );

  const apiKey = memoryKeys[selectedProvider] ?? storedKey;
  const isSampleMode = repo.source === "demo" || isDemoMode;

  const validationError = useMemo(
    () => (isSampleMode ? null : validateProviderApiKey(selectedProvider, apiKey)),
    [isSampleMode, selectedProvider, apiKey],
  );

  const keyWarning = useMemo(
    () => (isSampleMode ? null : getProviderApiKeyWarning(selectedProvider, apiKey)),
    [isSampleMode, selectedProvider, apiKey],
  );

  const displayKeyError = isSampleMode ? null : (keyError ?? validationError);
  const canGenerate =
    isSampleMode || (apiKey.trim().length > 0 && validationError === null);

  const activeProviderOption = useMemo(
    () =>
      KEY_SETUP_CONSTANTS.PROVIDERS.find(
        (option) => option.id === selectedProvider,
      ) ?? KEY_SETUP_CONSTANTS.PROVIDERS[2],
    [selectedProvider],
  );

  const { copied: copiedPrompt, copy } = useCopyToClipboard();

  const selectProvider = useCallback((provider: AIProviderId) => {
    setSelectedProvider(provider);
    setShowKey(false);
    setKeyError(null);
  }, []);

  const handleApiKeyChange = useCallback(
    (nextKey: string) => {
      const storageKey = PROVIDER_STORAGE_KEYS[selectedProvider];
      const persisted = nextKey.trim()
        ? setStorageItem(storageKey, nextKey)
        : removeStorageItem(storageKey);

      setMemoryKeys((prev) => {
        const next = { ...prev };
        if (persisted) {
          delete next[selectedProvider];
        } else {
          next[selectedProvider] = nextKey;
        }
        return next;
      });
      setKeyError(null);
      notifyKeyListeners();
    },
    [selectedProvider],
  );

  const toggleShowKey = useCallback(() => {
    setShowKey((prev) => !prev);
  }, []);

  const clearStoredKey = useCallback(() => {
    const storageKey = PROVIDER_STORAGE_KEYS[selectedProvider];
    const removed = removeStorageItem(storageKey);

    setMemoryKeys((prev) => {
      const next = { ...prev };
      if (removed) {
        delete next[selectedProvider];
      } else {
        next[selectedProvider] = "";
      }
      return next;
    });
    setShowKey(false);
    setKeyError(null);
    notifyKeyListeners();
  }, [selectedProvider]);

  const handleGenerate = useCallback((): KeySetupGeneratePayload | null => {
    const trimmedKey = apiKey.trim();

    if (!isSampleMode) {
      if (!trimmedKey) {
        setKeyError(
          `${activeProviderOption.name} ${KEY_SETUP_CONSTANTS.KEY_CARD.MISSING_KEY_ERROR_SUFFIX}`,
        );
        return null;
      }

      const formatError = validateProviderApiKey(selectedProvider, trimmedKey);
      if (formatError) {
        setKeyError(formatError);
        return null;
      }
    }

    const payload: KeySetupGeneratePayload = {
      provider: selectedProvider,
      apiKey: isSampleMode ? "" : trimmedKey,
      isSampleMode,
    };

    setKeyError(null);
    onGenerate?.(payload);
    return payload;
  }, [apiKey, isSampleMode, activeProviderOption.name, selectedProvider, onGenerate]);

  const handleCopyPromptPack = useCallback(async (): Promise<boolean> => {
    const pack = buildMcpPack(repo);
    return copy(pack.promptPack);
  }, [repo, copy]);

  const handleJoinWaitlist = useCallback(() => {
    setWaitlistJoined(true);
    onJoinWaitlist?.();
  }, [onJoinWaitlist]);

  return {
    selectedProvider,
    activeProviderOption,
    apiKey,
    showKey,
    keyError: displayKeyError,
    keyWarning,
    isSampleMode,
    canGenerate,
    copiedPrompt,
    waitlistJoined,
    selectProvider,
    handleApiKeyChange,
    toggleShowKey,
    clearStoredKey,
    handleGenerate,
    handleCopyPromptPack,
    handleJoinWaitlist,
  };
};
