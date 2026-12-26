export type HeaderSectionId = "how-it-works" | "privacy" | "sample";

export interface HeaderNavItem {
  readonly id: HeaderSectionId;
  readonly label: string;
  readonly href: `#${HeaderSectionId}`;
}
