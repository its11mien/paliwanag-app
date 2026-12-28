import type { IconType } from "react-icons";
import { FiArrowRight } from "react-icons/fi";
import { LuKeyRound, LuShieldCheck, LuUserX } from "react-icons/lu";
import type {
  PrivacyCardItem,
  PrivacyIconKey,
} from "@/features/LandingPage/Privacy/model/types/privacyView.types";

const CARD_ICONS: Record<PrivacyIconKey, IconType> = {
  no_account: LuUserX,
  browser_key: LuKeyRound,
  preview_files: LuShieldCheck,
};

const CARDS: readonly PrivacyCardItem[] = [
  {
    id: "no_account",
    title: "No account",
    description:
      "Start immediately with no sign-up, login wall, or tracking profile.",
    icon: "no_account",
  },
  {
    id: "browser_key",
    title: "Key stays in your browser",
    description:
      "Your AI key and GitHub token live in localStorage and go straight to their own API.",
    icon: "browser_key",
  },
  {
    id: "preview_files",
    title: "You see files before AI does",
    description:
      "Inspect every selected file and token count before sending anything to a model.",
    icon: "preview_files",
  },
] as const;

export const PRIVACY_CONSTANTS = {
  SECTION_ID: "privacy",
  HEADING: "Privacy",
  CARDS,
  CTA: {
    HEADING: "Ready before your interview",
    SUBTITLE: "Turn your repository into clear talking points in minutes.",
    BUTTON_LABEL: "Scan a repo",
    REPO_INPUT_SELECTOR: 'input[type="url"]',
  },
  CARD_ICONS,
  ICONS: {
    CTA_ARROW: FiArrowRight,
  },
} as const;
