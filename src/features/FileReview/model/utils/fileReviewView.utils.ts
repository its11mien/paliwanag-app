import { EXCLUDED_CATEGORY_LABELS } from "@/features/FileReview/model/constants/fileReviewView.constants";
import type { FileCategoryBadge } from "@/features/FileReview/model/types/fileReviewView.types";
import type { ExcludedNoiseCategory } from "@/lib/types/repo.types";

const NUMBER_FORMATTER = new Intl.NumberFormat("en-US");
const KB = 1024;
const MB = KB * 1024;

export const formatNumber = (value: number): string =>
  NUMBER_FORMATTER.format(Math.max(0, Math.round(value)));

export const formatBytes = (bytes: number): string => {
  const safeBytes = Math.max(0, bytes);
  if (safeBytes < KB) {
    return `${Math.round(safeBytes)} B`;
  }
  if (safeBytes < MB) {
    return `${(safeBytes / KB).toFixed(1)} KB`;
  }
  return `${(safeBytes / MB).toFixed(1)} MB`;
};

export const formatTokenBudget = (
  queuedTokens: number,
  tokenBudgetCap: number,
): string => `${formatNumber(queuedTokens)} / ${formatNumber(tokenBudgetCap)}`;

export const calculateBudgetPercent = (
  queuedTokens: number,
  tokenBudgetCap: number,
): number => {
  if (tokenBudgetCap <= 0 || queuedTokens <= 0) {
    return 0;
  }

  return Math.min(100, Math.round((queuedTokens / tokenBudgetCap) * 100));
};

export const resolveFileCategoryBadge = (
  filePath: string,
  signalReason: string,
): FileCategoryBadge => {
  const lowerPath = filePath.toLowerCase();
  const lowerReason = signalReason.toLowerCase();
  const fileName = lowerPath.split("/").pop() ?? lowerPath;

  if (/^readme(\.[a-z0-9]+)?$/i.test(fileName) || lowerReason.includes("overview")) {
    return { label: "README", tone: "primary" };
  }

  if (
    fileName === "package.json" ||
    fileName === "pyproject.toml" ||
    fileName === "cargo.toml" ||
    fileName === "go.mod" ||
    lowerReason.includes("manifest")
  ) {
    return { label: "Manifest", tone: "warning" };
  }

  if (
    lowerPath.endsWith(".sql") ||
    lowerPath.endsWith(".prisma") ||
    lowerPath.endsWith(".graphql") ||
    lowerReason.includes("schema")
  ) {
    return { label: "Schema", tone: "accent" };
  }

  if (
    lowerPath.includes("/api/") ||
    lowerPath.includes("/routes/") ||
    /(^|\/)(page|route)\.(ts|tsx|js|jsx)$/i.test(lowerPath)
  ) {
    return { label: "Route", tone: "success" };
  }

  if (
    /(^|\/)(main|app|server|index|layout|worker)\.(ts|tsx|js|jsx|py|go|rs)$/i.test(
      lowerPath,
    ) ||
    lowerReason.includes("entry")
  ) {
    return { label: "Entry", tone: "primary" };
  }

  if (
    lowerReason.includes("config") ||
    fileName.includes(".config.") ||
    fileName.startsWith("tsconfig")
  ) {
    return { label: "Config", tone: "neutral" };
  }

  return { label: "Core", tone: "neutral" };
};

export const formatExcludedCategoryLabel = (
  category: ExcludedNoiseCategory,
): string => EXCLUDED_CATEGORY_LABELS[category];
