export type HeaderSectionId =
  | "how-it-works"
  | "what-you-get"
  | "privacy"
  | "faq";

export interface HeaderNavItem {
  readonly id: HeaderSectionId;
  readonly label: string;
  readonly href: `#${HeaderSectionId}`;
}
