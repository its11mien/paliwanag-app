import { FiMenu, FiX } from "react-icons/fi";
import type {
  HeaderNavItem,
  HeaderSectionId,
} from "@/features/Header/model/types/headerView.types";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";

const NAV_ITEMS: readonly HeaderNavItem[] = [
  { id: "how-it-works", label: "How it works", href: "#how-it-works" },
  { id: "what-you-get", label: "What you get", href: "#what-you-get" },
  { id: "privacy", label: "Privacy", href: "#privacy" },
  { id: "faq", label: "FAQ", href: "#faq" },
] as const;

const SECTION_IDS: readonly HeaderSectionId[] = NAV_ITEMS.map(
  (item) => item.id,
);

export const HEADER_CONSTANTS = {
  BRAND: {
    ARIA_LABEL: "Paliwanag",
    WORDMARK: "aliwanag",
    HREF: "/",
    LOGO_SIZE: 28,
  },
  GITHUB_LINK: {
    LABEL: "GitHub",
    HREF: "https://github.com/its11mien/paliwanag-app",
  },
  CTA: {
    LABEL: "Try the sample",
    HREF: ROUTE_PATHS.FILES_DEMO,
  },
  NAV_ARIA_LABEL: "Primary navigation",
  MOBILE_MENU_OPEN_LABEL: "Open navigation menu",
  MOBILE_MENU_CLOSE_LABEL: "Close navigation menu",
  APP_HEADER: {
    ROUTE_STEPS: {
      "/files": "Step 2 of 4 · Files",
      "/key": "Step 3 of 4 · Key",
      "/notes": "Step 4 of 4 · Notes",
    } as Record<string, string>,
    SAMPLE_BADGE_LABEL: "Sample",
    EXIT_LABEL: "Exit",
  },
  NAV_ITEMS,
  SECTION_IDS,
  SCROLL_SPY: {
    ROOT_MARGIN: "-20% 0px -60% 0px",
    THRESHOLDS: [0, 0.25, 0.5, 0.75, 1] as number[],
  },
  ICONS: {
    MENU: FiMenu,
    CLOSE: FiX,
  },
} as const;
