import type {
  HeaderNavItem,
  HeaderSectionId,
} from "@/features/Header/model/types/headerView.types";

const NAV_ITEMS: readonly HeaderNavItem[] = [
  { id: "how-it-works", label: "How it works", href: "#how-it-works" },
  { id: "privacy", label: "Privacy", href: "#privacy" },
  { id: "sample", label: "Sample", href: "#sample" },
] as const;

const SECTION_IDS: readonly HeaderSectionId[] = NAV_ITEMS.map(
  (item) => item.id,
);

export const HEADER_CONSTANTS = {
  BRAND: {
    ARIA_LABEL: "paliwanag",
    WORDMARK: "aliwanag",
    HREF: "/",
    LOGO_SRC: "/paliwanag_logo.svg",
    LOGO_SIZE: 34,
  },
  NAV_ARIA_LABEL: "Primary navigation",
  NAV_ITEMS,
  SECTION_IDS,
  SCROLL_SPY: {
    ROOT_MARGIN: "-20% 0px -60% 0px",
    THRESHOLDS: [0, 0.25, 0.5, 0.75, 1] as number[],
  },
} as const;
