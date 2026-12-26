import type { AiProvider } from "@/lib/types/byok.types";
import type { RepoSource } from "@/lib/types/repo.types";

export type ConfidenceTag = "found_in_code" | "inferred";

export interface NoteItem {
  readonly title: string;
  readonly detail: string;
  readonly fileRef?: string;
  readonly tag: ConfidenceTag;
}

export interface InterviewQA {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
  readonly fileRef?: string;
  readonly tag: ConfidenceTag;
}

export type NoteSectionKey =
  | "overview"
  | "stack"
  | "data_flow"
  | "trade_offs"
  | "qas";

export type StructuredNoteSectionKey = Exclude<NoteSectionKey, "qas">;

export interface NoteSection {
  readonly key: StructuredNoteSectionKey;
  readonly title: string;
  readonly summary: string;
  readonly items: readonly NoteItem[];
}

export interface GeneratedNotes {
  readonly repoFullName: string;
  readonly generatedAt: string;
  readonly provider: AiProvider | "demo";
  readonly source: RepoSource;
  readonly sections: readonly NoteSection[];
  readonly qas: readonly InterviewQA[];
}
