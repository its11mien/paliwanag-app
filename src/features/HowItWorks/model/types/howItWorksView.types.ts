export type HowItWorksIconKey = "scan" | "generate" | "practice";

export interface HowItWorksStep {
  readonly number: string;
  readonly title: string;
  readonly description: string;
  readonly icon: HowItWorksIconKey;
}
