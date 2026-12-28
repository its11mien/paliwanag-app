import type { AiProvider } from "@/lib/types/byok.types";
import type { RepoSource } from "@/lib/types/repo.types";

export type ConfidenceTag = "found_in_code" | "inferred";

export type DataFlowNodeKind =
  | "client"
  | "api"
  | "database"
  | "worker"
  | "queue"
  | "retry"
  | "service";

export interface DataFlowNodePosition {
  readonly x: number;
  readonly y: number;
}

export interface DataFlowNodeItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly kind?: DataFlowNodeKind;
  readonly summary: string;
  readonly explanation: string;
  readonly codeSnippet?: string;
  readonly codeLanguage?: string;
  readonly interviewTakeaway: string;
  readonly fileRef?: string;
  readonly tag?: ConfidenceTag;
  readonly position?: DataFlowNodePosition;
}

export interface DataFlowEdgeItem {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly label?: string;
  readonly animated?: boolean;
}

export interface DataFlowGraph {
  readonly nodes: readonly DataFlowNodeItem[];
  readonly edges: readonly DataFlowEdgeItem[];
}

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
  readonly dataFlow?: DataFlowGraph;
}

export interface GeneratedNotes {
  readonly repoFullName: string;
  readonly generatedAt: string;
  readonly provider: AiProvider | "demo";
  readonly source: RepoSource;
  readonly sections: readonly NoteSection[];
  readonly qas: readonly InterviewQA[];
}
