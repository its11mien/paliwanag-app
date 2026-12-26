export type ComparisonVariant = "before" | "after";

export interface ComparisonCardData {
  readonly id: ComparisonVariant;
  readonly variant: ComparisonVariant;
  readonly title: string;
  readonly points: readonly string[];
}
