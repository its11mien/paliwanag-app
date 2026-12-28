import type { FooterNavItem } from "@/features/Footer/model/types/footerView.types";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";

const NAV_ITEMS: readonly FooterNavItem[] = [
  { label: "GitHub", href: "https://github.com/its11mien/paliwanag-app" },
  {
    label: "License",
    href: "https://github.com/its11mien/paliwanag-app/blob/main/LICENSE",
  },
  { label: "Privacy", href: "/#privacy" },
  { label: "Sample", href: ROUTE_PATHS.FILES_DEMO },
] as const;

export const FOOTER_CONSTANTS = {
  NAV_ARIA_LABEL: "Footer navigation",
  NAV_ITEMS,
  COPYRIGHT: "© 2026 Paliwanag. Open source under the MIT License.",
  DEVELOPED_BY: "Built by 11mien",
  BRAND: {
    ARIA_LABEL: "Paliwanag",
    WORDMARK: "aliwanag",
    HREF: "/",
    LOGO_SIZE: 24,
  },
} as const;
