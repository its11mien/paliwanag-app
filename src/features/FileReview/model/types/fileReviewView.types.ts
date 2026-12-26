export type FileCategoryLabel =
  | "README"
  | "Manifest"
  | "Schema"
  | "Config"
  | "Entry"
  | "Route"
  | "Core";

export type FileCategoryBadgeTone =
  | "primary"
  | "secondary"
  | "accent"
  | "neutral"
  | "success"
  | "warning";

export interface FileCategoryBadge {
  readonly label: FileCategoryLabel;
  readonly tone: FileCategoryBadgeTone;
}

export interface FileReviewStats {
  readonly totalFound: number;
  readonly selectedCount: number;
  readonly excludedCount: number;
  readonly budgetPercent: number;
}
