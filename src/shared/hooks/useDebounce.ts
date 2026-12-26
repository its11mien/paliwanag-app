"use client";

import { useEffect, useState } from "react";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";

export const useDebounce = <T>(
  value: T,
  delayMs: number = UI_CONSTANTS.DEFAULT_DEBOUNCE_MS,
): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, Math.max(0, delayMs));

    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
};
