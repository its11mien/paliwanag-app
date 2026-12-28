import { FiArrowRight } from "react-icons/fi";

export interface PrivacyHop {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
}

const HOPS: readonly PrivacyHop[] = [
  {
    id: "browser",
    label: "Your browser",
    detail: "Runs the static Next.js app, filters file trees, and holds keys in localStorage.",
  },
  {
    id: "github",
    label: "GitHub API",
    detail: "Fetches public repo files directly, or private files using your optional PAT.",
  },
  {
    id: "provider",
    label: "Your AI provider",
    detail: "Receives only the selected files directly from your browser using your API key.",
  },
] as const;

export const PRIVACY_CONSTANTS = {
  SECTION_ID: "privacy",
  EYEBROW: "Privacy",
  HEADING: "No Paliwanag server sits in the middle.",
  SUBTITLE:
    "Paliwanag ships as a static export with zero backend routes or databases. Your browser talks straight to api.github.com and your chosen AI provider.",
  HOPS,
  FLOW_ARIA_LABEL: "Browser data flow",
  STORAGE_NOTE:
    "Stored in localStorage only: your theme preference, optional GitHub PAT, optional provider API keys, and per-repo Q&A practice progress. Clear them anytime from the UI or browser settings.",
  CTA: {
    HEADING: "Ready before your next interview?",
    SUBTITLE: "Scan a public repository or explore the real sample notes first.",
    BUTTON_LABEL: "Scan a repo",
    REPO_INPUT_SELECTOR: 'input[type="url"]',
  },
  ICONS: {
    CTA_ARROW: FiArrowRight,
  },
} as const;
