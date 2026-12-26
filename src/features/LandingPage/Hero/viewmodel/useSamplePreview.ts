"use client";

import { useCallback, useState } from "react";

export interface UseSamplePreviewResult {
  isAnswerRevealed: boolean;
  toggleAnswer: () => void;
}

export const useSamplePreview = (): UseSamplePreviewResult => {
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);

  const toggleAnswer = useCallback(() => {
    setIsAnswerRevealed((prev) => !prev);
  }, []);

  return {
    isAnswerRevealed,
    toggleAnswer,
  };
};
