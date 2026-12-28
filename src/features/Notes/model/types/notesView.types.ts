import type { ConfidenceTag, GeneratedNotes } from "@/lib/types/notes.types";
import type { ScannedRepo } from "@/lib/types/repo.types";
import type { WorkflowStep } from "@/shared/components/WorkflowStepper/WorkflowStepper";

export type NotesSectionId =
  | "overview"
  | "stack"
  | "data-flow"
  | "trade-offs"
  | "interview-qas";

export type NotesSectionIconKey =
  | "overview"
  | "stack"
  | "data-flow"
  | "trade-offs"
  | "interview-qas";

export interface NotesNavEntry {
  readonly id: NotesSectionId;
  readonly label: string;
  readonly icon: NotesSectionIconKey;
}

export interface EvidenceBadgeMeta {
  readonly label: string;
  readonly tone: "success" | "warning";
}

export interface OverviewPillar {
  readonly tag: "WHAT" | "HOW" | "WHY";
  readonly title: string;
  readonly detail: string;
}

export interface StackEntry {
  readonly name: string;
  readonly role: string;
  readonly detail: string;
}

export interface TradeOffBreakdown {
  readonly what: string;
  readonly how: string;
  readonly why: string;
}

export interface NotesViewProps {
  readonly repo?: ScannedRepo;
  readonly notes?: GeneratedNotes;
  readonly isDemoMode?: boolean;
  readonly onStepClick?: (step: WorkflowStep) => void;
}

export type ResolveEvidenceBadge = (tag: ConfidenceTag) => EvidenceBadgeMeta;
