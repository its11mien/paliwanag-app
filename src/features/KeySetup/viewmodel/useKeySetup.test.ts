import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  KEY_SETUP_CONSTANTS,
  PROVIDER_STORAGE_KEYS,
} from "@/features/KeySetup/model/constants/keySetupView.constants";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { useKeySetup } from "./useKeySetup";

describe("useKeySetup", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults to Gemini and persists separate keys per provider in localStorage", () => {
    const { result } = renderHook(() => useKeySetup({ repo: DEMO_REPO }));

    expect(result.current.selectedProvider).toBe("gemini");
    expect(result.current.activeProviderOption.name).toBe("Gemini");
    expect(result.current.apiKey).toBe("");

    act(() => {
      result.current.handleApiKeyChange("test-gemini-placeholder");
    });

    expect(result.current.apiKey).toBe("test-gemini-placeholder");
    expect(window.localStorage.getItem(PROVIDER_STORAGE_KEYS.gemini)).toBe(
      "test-gemini-placeholder",
    );

    act(() => {
      result.current.selectProvider("openai");
    });

    expect(result.current.selectedProvider).toBe("openai");
    expect(result.current.apiKey).toBe("");

    act(() => {
      result.current.handleApiKeyChange("test-openai-placeholder");
    });
    expect(window.localStorage.getItem(PROVIDER_STORAGE_KEYS.openai)).toBe(
      "test-openai-placeholder",
    );

    act(() => {
      result.current.selectProvider("gemini");
    });
    expect(result.current.apiKey).toBe("test-gemini-placeholder");
  });

  it("toggles showKey visibility and clears the stored key for the selected provider", () => {
    const { result } = renderHook(() => useKeySetup({ repo: DEMO_REPO }));

    act(() => {
      result.current.handleApiKeyChange("test-clear-placeholder");
      result.current.toggleShowKey();
    });

    expect(result.current.showKey).toBe(true);
    expect(result.current.apiKey).toBe("test-clear-placeholder");

    act(() => {
      result.current.clearStoredKey();
    });

    expect(result.current.apiKey).toBe("");
    expect(result.current.showKey).toBe(false);
    expect(window.localStorage.getItem(PROVIDER_STORAGE_KEYS.gemini)).toBeNull();
  });

  it("allows empty key generation in Sample mode and requires a key in live mode", () => {
    const onGenerate = vi.fn();
    const { result: demoResult } = renderHook(() =>
      useKeySetup({ repo: DEMO_REPO, onGenerate }),
    );

    act(() => {
      demoResult.current.handleGenerate();
    });

    expect(demoResult.current.keyError).toBeNull();
    expect(onGenerate).toHaveBeenCalledWith({
      provider: "gemini",
      apiKey: "",
      isSampleMode: true,
    });

    const liveRepo = { ...DEMO_REPO, source: "live" as const };
    const onLiveGenerate = vi.fn();
    const { result: liveResult } = renderHook(() =>
      useKeySetup({ repo: liveRepo, onGenerate: onLiveGenerate }),
    );

    act(() => {
      liveResult.current.handleGenerate();
    });

    expect(liveResult.current.keyError).toContain(
      KEY_SETUP_CONSTANTS.KEY_CARD.MISSING_KEY_ERROR_SUFFIX,
    );
    expect(onLiveGenerate).not.toHaveBeenCalled();

    act(() => {
      liveResult.current.handleApiKeyChange("test-live-placeholder");
    });

    act(() => {
      liveResult.current.handleGenerate();
    });

    expect(liveResult.current.keyError).toBeNull();
    expect(onLiveGenerate).toHaveBeenCalledWith({
      provider: "gemini",
      apiKey: "test-live-placeholder",
      isSampleMode: false,
    });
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
