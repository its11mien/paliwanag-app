import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { useCopyToClipboard } from "./useCopyToClipboard";

const setClipboard = (writeText?: (text: string) => Promise<void>) => {
  Object.defineProperty(navigator, "clipboard", {
    writable: true,
    configurable: true,
    value: writeText ? { writeText } : undefined,
  });
};

describe("useCopyToClipboard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("copies text to clipboard and resets copied state after the delay", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);

    const { result } = renderHook(() => useCopyToClipboard(1500));

    let succeeded = false;
    await act(async () => {
      succeeded = await result.current.copy("What / How / Why notes");
    });

    expect(succeeded).toBe(true);
    expect(writeText).toHaveBeenCalledWith("What / How / Why notes");
    expect(result.current.copied).toBe(true);
    expect(result.current.error).toBeNull();

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(result.current.copied).toBe(false);
  });

  it("reports an error when the clipboard API is unavailable", async () => {
    setClipboard(undefined);

    const { result } = renderHook(() => useCopyToClipboard());

    let succeeded = true;
    await act(async () => {
      succeeded = await result.current.copy("sample");
    });

    expect(succeeded).toBe(false);
    expect(result.current.copied).toBe(false);
    expect(result.current.error).toBe(UI_CONSTANTS.COPY_ERROR_MESSAGE);
  });

  it("exposes the error message when writeText rejects", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("Permission denied"));
    setClipboard(writeText);

    const { result } = renderHook(() => useCopyToClipboard());

    let succeeded = true;
    await act(async () => {
      succeeded = await result.current.copy("secret");
    });

    expect(succeeded).toBe(false);
    expect(result.current.copied).toBe(false);
    expect(result.current.error).toBe("Permission denied");
  });

  it("clears copied and error states when reset is called", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);

    const { result } = renderHook(() => useCopyToClipboard(5000));

    await act(async () => {
      await result.current.copy("text");
    });
    expect(result.current.copied).toBe(true);

    act(() => {
      result.current.reset();
    });

    expect(result.current.copied).toBe(false);
    expect(result.current.error).toBeNull();
  });
});
