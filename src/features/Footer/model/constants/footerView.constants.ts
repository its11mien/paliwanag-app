import type { FooterNavItem } from "@/features/Footer/model/types/footerView.types";

const NAV_ITEMS: readonly FooterNavItem[] = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Privacy", href: "#privacy" },
  { label: "Sample", href: "#sample" },
] as const;

export const FOOTER_CONSTANTS = {
  NAV_ARIA_LABEL: "Footer navigation",
  NAV_ITEMS,
  COPYRIGHT: "© 2026 Paliwanag. All rights reserved.",
  DEVELOPED_BY: "Developed by 11mien",
  BRAND: {
    ARIA_LABEL: "paliwanag",
    WORDMARK: "aliwanag",
    HREF: "/",
    LOGO_SRC: "/paliwanag_logo.svg",
    LOGO_BASE_SIZE: 112,
  },
} as const;
