import {
  FiArrowRight,
  FiChevronDown,
  FiChevronUp,
  FiCompass,
  FiFileText,
  FiFilter,
} from "react-icons/fi";
import type { ExcludedNoiseCategory } from "@/lib/types/repo.types";

export const EXCLUDED_CATEGORY_LABELS: Record<ExcludedNoiseCategory, string> = {
  dependencies: "Dependencies",
  git_metadata: "Git metadata",
  lockfiles: "Lockfiles",
  images_media: "Images & media",
  build_output: "Build output",
  binary_or_minified: "Binary & minified",
  low_signal: "Low-signal files",
};

export const FILE_REVIEW_CONSTANTS = {
  STATES: {
    SCANNING_REPO_FALLBACK: "Scanning repository...",
    SCANNING_SPINNER_LABEL: "Scanning repository tree",
    SCANNING_HEADING: "Scanning repository files...",
    SCANNING_DESCRIPTION_PREFIX:
      "Filtering out noise and selecting high-signal source files from ",
    ERROR_REPO_FALLBACK: "Repository error",
    ERROR_TITLE: "Unable to scan repository",
    ERROR_EMPTY_MESSAGE: "No repository data available.",
    TAKE_TOUR_LABEL: "Take the tour",
  },
  RATE_LIMIT_RECOVERY: {
    HEADING: "Continue without losing your place",
    DESCRIPTION:
      "Add a fine-grained, read-only GitHub token scoped to Public repositories only (7-day expiration recommended) to raise the limit from 60 to 5,000 requests/hour.",
    INPUT_LABEL: "GitHub personal access token",
    INPUT_PLACEHOLDER: "github_pat_... or ghp_...",
    SESSION_ONLY_LABEL: "This session only (shared PC)",
    RETRY_BUTTON_LABEL: "Retry scan with token",
  },
  STATS: {
    FOUND_SUFFIX: "found",
    FOUND_SUBTITLE: "Total blobs in tree",
    SELECTED_SUFFIX: "selected",
    SELECTED_SUBTITLE: "High-signal files",
    EXCLUDED_SUFFIX: "excluded",
    EXCLUDED_SUBTITLE: "Noise filtered out",
  },
  SELECTED_LIST: {
    TITLE: "Selected files",
    HINT: "Click a row to see why it was picked",
    EMPTY_MESSAGE: "No high-signal files were selected for this repository.",
    REASON_LABEL: "Why it was picked:",
    TOKENS_LABEL: "Estimated tokens:",
  },
  EXCLUDED_ACCORDION: {
    TITLE_PREFIX: "Excluded",
    EMPTY_MESSAGE: "No noise files were excluded from this repository.",
    FILES_UNIT: "files",
    FILE_UNIT: "file",
  },
  BUDGET_CARD: {
    TITLE: "Context budget",
    SUBTITLE: "Only selected files are sent to your AI provider.",
    ESTIMATED_TOKENS_LABEL: "Estimated tokens",
    PROGRESS_ARIA_LABEL: "Context token budget usage",
    TRUNCATED_NOTICE:
      "Large repository trimmed to stay within the 15,000-token budget cap.",
    SKIPPED_FILES_LABEL: "Skipped due to budget or size",
    CONTINUE_BUTTON_LABEL: "Continue",
    CHANGE_REPO_LABEL: "Change repo",
  },
  ICONS: {
    TOUR: FiCompass,
    CONTINUE: FiArrowRight,
    FILTER: FiFilter,
    FILE: FiFileText,
    CHEVRON_DOWN: FiChevronDown,
    CHEVRON_UP: FiChevronUp,
  },
} as const;
