export type PrivacyIconKey = "no_account" | "browser_key" | "preview_files";

export interface PrivacyCardItem {
  readonly id: PrivacyIconKey;
  readonly title: string;
  readonly description: string;
  readonly icon: PrivacyIconKey;
}
