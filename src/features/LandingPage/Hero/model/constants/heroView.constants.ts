import {
  FiArrowRight,
  FiChevronDown,
  FiChevronUp,
  FiCode,
  FiEye,
  FiEyeOff,
  FiGithub,
  FiLock,
} from "react-icons/fi";
import { HiSparkles } from "react-icons/hi";
import { STORAGE_KEYS } from "@/shared/constants/storage.constants";

export const HERO_CONSTANTS = {
  STORAGE_KEYS: {
    GITHUB_PAT: STORAGE_KEYS.GITHUB_PAT,
  },
  TOP_ROW: {
    DEMO_BUTTON_LABEL: "Try the sample",
    DEMO_REPO_URL: "https://github.com/its11mien/paliwanag-app",
  },
  COPY: {
    HEADLINE: "Understand any repo well enough to explain it.",
    SUBHEADLINE:
      "Paste a GitHub URL and get What / How / Why talking points from your real code.",
    TRUST_LINE: "No account · Your key stays in your browser · Open source",
  },
  FORM: {
    REPO_INPUT_LABEL: "GitHub repository URL",
    REPO_INPUT_PLACEHOLDER: "https://github.com/owner/repo",
    SCAN_BUTTON_LABEL: "Scan repo",
  },
  TOKEN_ACCORDION: {
    TITLE: "Private repo or hit rate limit? Add a token",
    INPUT_LABEL: "GitHub personal access token",
    INPUT_PLACEHOLDER: "github_pat_... or ghp_...",
    SHOW_TOKEN_LABEL: "Show token",
    HIDE_TOKEN_LABEL: "Hide token",
    CLEAR_BUTTON_LABEL: "Clear token",
    SESSION_ONLY_LABEL: "This session only (shared PC)",
    END_SESSION_LABEL: "End session / Clear all",
    HELPER_NOTE:
      "Raises GitHub's limit from 60 to 5,000 req/hr (helpful on shared Wi-Fi, school, or VPN IPs). Recommended: use a fine-grained, read-only token scoped to Public repositories only with a 7-day expiration. Sent only to api.github.com.",
  },
  VALIDATION: {
    EMPTY_URL_ERROR:
      "Paste a GitHub repository URL to scan (e.g., https://github.com/owner/repo).",
    INVALID_URL_ERROR:
      "Enter a valid GitHub repository URL like https://github.com/owner/repo.",
  },
  SAMPLE_PREVIEW: {
    REPO_NAME: "sample-dev/task-queue",
    SAMPLE_BADGE: "Sample",
    DECISION_TITLE: "PostgreSQL as the job queue",
    FOUND_BADGE: "Found in code",
    SNIPPET_PATH: "src/queue/worker.ts",
    SNIPPET_CODE:
      "SELECT * FROM jobs WHERE status = 'pending' FOR UPDATE SKIP LOCKED LIMIT 1;",
    QA_LABEL: "Interview Q&A",
    QA_QUESTION: "How are duplicates avoided?",
    QA_REVEAL_LABEL: "Tap to reveal",
    QA_HIDE_LABEL: "Hide answer",
    QA_ANSWER: "Workers lock rows with SKIP LOCKED.",
  },
  ICONS: {
    ARROW_RIGHT: FiArrowRight,
    CHEVRON_DOWN: FiChevronDown,
    CHEVRON_UP: FiChevronUp,
    CODE: FiCode,
    DEMO: HiSparkles,
    EYE: FiEye,
    EYE_OFF: FiEyeOff,
    GITHUB: FiGithub,
    LOCK: FiLock,
  },
} as const;
