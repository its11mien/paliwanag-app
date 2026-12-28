"use client";

import { useCallback, useMemo, useState } from "react";
import type { FileReviewStats } from "@/features/FileReview/model/types/fileReviewView.types";
import {
  calculateBudgetPercent,
  formatTokenBudget,
} from "@/features/FileReview/model/utils/fileReviewView.utils";
import type { ScannedRepo } from "@/lib/types/repo.types";

export interface UseFileReviewResult extends FileReviewStats {
  expandedFilePath: string | null;
  isExcludedOpen: boolean;
  formattedTokenBudget: string;
  toggleFile: (path: string) => void;
  toggleExcluded: () => void;
}

export const useFileReview = (repo: ScannedRepo): UseFileReviewResult => {
  const [expandedFilePath, setExpandedFilePath] = useState<string | null>(null);
  const [isExcludedOpen, setIsExcludedOpen] = useState(false);

  const toggleFile = useCallback((path: string) => {
    setExpandedFilePath((current) => (current === path ? null : path));
  }, []);

  const toggleExcluded = useCallback(() => {
    setIsExcludedOpen((prev) => !prev);
  }, []);

  const stats = useMemo<FileReviewStats>(() => {
    const selectedCount = repo.highSignalFiles.length;
    const excludedCount = repo.excludedNoise.reduce(
      (sum, group) => sum + group.count,
      0,
    );
    const totalFound = selectedCount + excludedCount;
    const budgetPercent = calculateBudgetPercent(
      repo.queuedTokens,
      repo.tokenBudgetCap,
    );

    return {
      totalFound,
      selectedCount,
      excludedCount,
      budgetPercent,
    };
  }, [repo]);

  const formattedTokenBudget = useMemo(
    () => formatTokenBudget(repo.queuedTokens, repo.tokenBudgetCap),
    [repo.queuedTokens, repo.tokenBudgetCap],
  );

  return {
    ...stats,
    expandedFilePath,
    isExcludedOpen,
    formattedTokenBudget,
    toggleFile,
    toggleExcluded,
  };
};
