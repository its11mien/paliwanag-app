import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  KEY_SETUP_CONSTANTS,
  PROVIDER_KEY_VALIDATION,
  PROVIDER_STORAGE_KEYS,
} from "@/features/KeySetup/model/constants/keySetupView.constants";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { useKeySetup } from "./useKeySetup";

const LIVE_REPO = { ...DEMO_REPO, source: "live" as const };
const VALID_GEMINI_KEY = "AIza00000000000000000000";
const VALID_OPENAI_KEY = "sk-000000000000000000000";
const VALID_ANTHROPIC_KEY = "sk-ant-00000000000000000";

describe("useKeySetup", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults to Gemini and persists separate keys per provider in localStorage", () => {
    const { result } = renderHook(() => useKeySetup({ repo: LIVE_REPO }));

    expect(result.current.selectedProvider).toBe("gemini");
    expect(result.current.activeProviderOption.name).toBe("Gemini");
    expect(result.current.apiKey).toBe("");

    act(() => {
      result.current.handleApiKeyChange(VALID_GEMINI_KEY);
    });

    expect(result.current.apiKey).toBe(VALID_GEMINI_KEY);
    expect(window.localStorage.getItem(PROVIDER_STORAGE_KEYS.gemini)).toBe(
      VALID_GEMINI_KEY,
    );

    act(() => {
      result.current.selectProvider("openai");
    });

    expect(result.current.selectedProvider).toBe("openai");
    expect(result.current.apiKey).toBe("");

    act(() => {
      result.current.handleApiKeyChange(VALID_OPENAI_KEY);
    });
    expect(window.localStorage.getItem(PROVIDER_STORAGE_KEYS.openai)).toBe(
      VALID_OPENAI_KEY,
    );

    act(() => {
      result.current.selectProvider("gemini");
    });
    expect(result.current.apiKey).toBe(VALID_GEMINI_KEY);
  });

  it("toggles showKey visibility and clears the stored key for the selected provider", () => {
    const { result } = renderHook(() => useKeySetup({ repo: LIVE_REPO }));

    act(() => {
      result.current.handleApiKeyChange(VALID_GEMINI_KEY);
      result.current.toggleShowKey();
    });

    expect(result.current.showKey).toBe(true);
    expect(result.current.apiKey).toBe(VALID_GEMINI_KEY);

    act(() => {
      result.current.clearStoredKey();
    });

    expect(result.current.apiKey).toBe("");
    expect(result.current.showKey).toBe(false);
    expect(window.localStorage.getItem(PROVIDER_STORAGE_KEYS.gemini)).toBeNull();
  });

  it("allows empty key generation in Sample mode and validates per-provider keys in live mode", () => {
    const onGenerate = vi.fn();
    const { result: demoResult } = renderHook(() =>
      useKeySetup({ repo: DEMO_REPO, isDemoMode: true, onGenerate }),
    );

    expect(demoResult.current.isSampleMode).toBe(true);
    expect(demoResult.current.canGenerate).toBe(true);
    expect(demoResult.current.keyError).toBeNull();

    act(() => {
      demoResult.current.handleGenerate();
    });

    expect(onGenerate).toHaveBeenCalledWith({
      provider: "gemini",
      apiKey: "",
      isSampleMode: true,
    });

    const onLiveGenerate = vi.fn();
    const { result: liveResult } = renderHook(() =>
      useKeySetup({ repo: LIVE_REPO, onGenerate: onLiveGenerate }),
    );

    // Empty untouched field: no error shown, Generate disabled
    expect(liveResult.current.keyError).toBeNull();
    expect(liveResult.current.canGenerate).toBe(false);

    act(() => {
      liveResult.current.handleGenerate();
    });

    expect(liveResult.current.keyError).toContain(
      KEY_SETUP_CONSTANTS.KEY_CARD.MISSING_KEY_ERROR_SUFFIX,
    );
    expect(onLiveGenerate).not.toHaveBeenCalled();

    // Invalid prefix for Gemini
    act(() => {
      liveResult.current.handleApiKeyChange("wrong-prefix-00000000000");
    });
    expect(liveResult.current.keyError).toBe(
      PROVIDER_KEY_VALIDATION.gemini.prefixError,
    );
    expect(liveResult.current.canGenerate).toBe(false);

    // Valid new Gemini AQ. prefix (with surrounding whitespace)
    act(() => {
      liveResult.current.handleApiKeyChange("  AQ.Ab8RN6-sample-key  ");
    });
    expect(liveResult.current.keyError).toBeNull();
    expect(liveResult.current.canGenerate).toBe(true);

    // Valid legacy Gemini AIza prefix
    act(() => {
      liveResult.current.handleApiKeyChange(VALID_GEMINI_KEY);
    });
    expect(liveResult.current.keyError).toBeNull();
    expect(liveResult.current.canGenerate).toBe(true);

    act(() => {
      liveResult.current.handleGenerate();
    });
    expect(onLiveGenerate).toHaveBeenCalledWith({
      provider: "gemini",
      apiKey: VALID_GEMINI_KEY,
      isSampleMode: false,
    });

    // Anthropic validation (sk-ant- and sk-ant-api03-)
    act(() => {
      liveResult.current.selectProvider("anthropic");
    });
    expect(liveResult.current.canGenerate).toBe(false);

    act(() => {
      liveResult.current.handleApiKeyChange("random-text");
    });
    expect(liveResult.current.keyError).toBe(
      PROVIDER_KEY_VALIDATION.anthropic.prefixError,
    );
    expect(liveResult.current.canGenerate).toBe(false);

    act(() => {
      liveResult.current.handleApiKeyChange("  sk-ant-api03-sample  ");
    });
    expect(liveResult.current.keyError).toBeNull();
    expect(liveResult.current.canGenerate).toBe(true);

    act(() => {
      liveResult.current.handleApiKeyChange(VALID_ANTHROPIC_KEY);
    });
    expect(liveResult.current.keyError).toBeNull();
    expect(liveResult.current.canGenerate).toBe(true);

    // OpenAI validation (sk-proj-, sk-svcacct-, sk-, and non-blocking sk-admin- warning)
    act(() => {
      liveResult.current.selectProvider("openai");
    });
    act(() => {
      liveResult.current.handleApiKeyChange("not-an-openai-key");
    });
    expect(liveResult.current.keyError).toBe(
      PROVIDER_KEY_VALIDATION.openai.prefixError,
    );
    expect(liveResult.current.canGenerate).toBe(false);

    for (const candidate of ["sk-proj-abc123", "sk-svcacct-xyz789", "  sk-legacy  "]) {
      act(() => {
        liveResult.current.handleApiKeyChange(candidate);
      });
      expect(liveResult.current.keyError).toBeNull();
      expect(liveResult.current.keyWarning).toBeNull();
      expect(liveResult.current.canGenerate).toBe(true);
    }

    act(() => {
      liveResult.current.handleApiKeyChange("sk-admin-org-key");
    });
    expect(liveResult.current.keyError).toBeNull();
    expect(liveResult.current.keyWarning).toBe(
      PROVIDER_KEY_VALIDATION.openai.warningMessage,
    );
    expect(liveResult.current.canGenerate).toBe(true);
  });

  it("copies the prompt pack to the clipboard and tracks waitlist click state", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      writable: true,
      configurable: true,
      value: { writeText },
    });
    const onJoinWaitlist = vi.fn();

    const { result } = renderHook(() =>
      useKeySetup({ repo: DEMO_REPO, onJoinWaitlist }),
    );

    let copied = false;
    await act(async () => {
      copied = await result.current.handleCopyPromptPack();
    });

    expect(copied).toBe(true);
    expect(result.current.copiedPrompt).toBe(true);
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining("sample-dev/task-queue"),
    );

    act(() => {
      result.current.handleJoinWaitlist();
    });

    expect(result.current.waitlistJoined).toBe(true);
    expect(onJoinWaitlist).toHaveBeenCalledTimes(1);
  });
});
