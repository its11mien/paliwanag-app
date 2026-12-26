"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";

export interface UseCopyToClipboardResult {
  copied: boolean;
  error: string | null;
  copy: (text: string) => Promise<boolean>;
  reset: () => void;
}

export const useCopyToClipboard = (
  resetDelayMs: number = UI_CONSTANTS.COPY_RESET_DELAY_MS,
): UseCopyToClipboardResult => {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearResetTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    clearResetTimer();
    setCopied(false);
    setError(null);
  }, [clearResetTimer]);

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      clearResetTimer();

      if (
        typeof navigator === "undefined" ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== "function"
      ) {
        setCopied(false);
        setError(UI_CONSTANTS.COPY_ERROR_MESSAGE);
        return false;
      }

      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setError(null);

        if (resetDelayMs > 0) {
          timerRef.current = setTimeout(() => {
            setCopied(false);
            timerRef.current = null;
          }, resetDelayMs);
        }

        return true;
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : UI_CONSTANTS.COPY_ERROR_MESSAGE;
        setCopied(false);
        setError(message);
        return false;
      }
    },
    [clearResetTimer, resetDelayMs],
  );

  useEffect(() => clearResetTimer, [clearResetTimer]);

  return { copied, error, copy, reset };
};
