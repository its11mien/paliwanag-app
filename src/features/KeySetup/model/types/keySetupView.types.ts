import type { AiProvider } from "@/lib/types/byok.types";
import type { ScannedRepo } from "@/lib/types/repo.types";
import type { WorkflowStep } from "@/shared/components/WorkflowStepper/WorkflowStepper";

export type AIProviderId = AiProvider;

export interface AIProviderOption {
  readonly id: AIProviderId;
  readonly name: string;
  readonly models: string;
  readonly docsUrl: string;
  readonly livePlaceholder: string;
}

export interface KeySetupGeneratePayload {
  readonly provider: AIProviderId;
  readonly apiKey: string;
  readonly isSampleMode: boolean;
}

export interface KeySetupViewProps {
  readonly repo?: ScannedRepo;
  readonly isDemoMode?: boolean;
  readonly onGenerate?: (payload: KeySetupGeneratePayload) => void;
  readonly onStepClick?: (step: WorkflowStep) => void;
  readonly onJoinWaitlist?: () => void;
}
