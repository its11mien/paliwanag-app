import type { AiProvider } from "@/lib/types/byok.types";
import type { RepoSource } from "@/lib/types/repo.types";

export type ConfidenceTag = "found_in_code" | "inferred";

export type QADifficulty = "Foundational" | "Intermediate" | "Deep-dive";

export interface EvidenceRef {
  readonly fileRef: string;
  readonly lineStart?: number;
  readonly lineEnd?: number;
  readonly snippet?: string;
}

export type DataFlowNodeKind =
  | "client"
  | "api"
  | "database"
  | "worker"
  | "queue"
  | "retry"
  | "service"
  | "actor"
  | "ui"
  | "logic"
  | "store"
  | "external";

export type DataFlowEdgeType = "main" | "branch" | "error";

export interface DataFlowNodePosition {
  readonly x: number;
  readonly y: number;
}

export interface DataFlowNodeItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly kind?: DataFlowNodeKind;
  readonly lane?: string;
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
  readonly edgeType?: DataFlowEdgeType;
  readonly quote?: string;
  readonly verified?: boolean;
  readonly animated?: boolean;
}

export interface DataFlowStepItem {
  readonly title: string;
  readonly plain?: string;
  readonly technical?: string;
  readonly node: string;
  readonly edge?: string;
  readonly dataIn?: Record<string, unknown>;
  readonly dataOut?: Record<string, unknown>;
  readonly changed?: readonly string[];
  readonly file?: string;
  readonly lines?: string;
  readonly failure?: string;
}

export interface DataFlowStory {
  readonly id: string;
  readonly title: string;
  readonly trigger?: string;
  readonly outcome?: string;
  readonly nodes: readonly DataFlowNodeItem[];
  readonly edges: readonly DataFlowEdgeItem[];
  readonly steps?: readonly DataFlowStepItem[];
}

export interface DataFlowGraph {
  readonly lanes?: readonly string[];
  readonly nodes: readonly DataFlowNodeItem[];
  readonly edges: readonly DataFlowEdgeItem[];
  readonly flows?: readonly DataFlowStory[];
}

export interface NoteItem {
  readonly title: string;
  readonly detail: string;
  readonly fileRef?: string;
  readonly tag: ConfidenceTag;
  readonly evidence?: EvidenceRef;
  readonly alternativeConsidered?: string;
  readonly whatYouGiveUp?: string;
  readonly whatWouldChangeNext?: string;
}

export interface InterviewQA {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
  readonly shortAnswer30s?: string;
  readonly followUp?: string;
  readonly pitfall?: string;
  readonly difficulty?: QADifficulty;
  readonly fileRef?: string;
  readonly tag: ConfidenceTag;
  readonly evidence?: EvidenceRef;
}

export interface NotesTldr {
  readonly oneLiner: string;
  readonly pitch30s: string;
}

export interface ArchitectureFolderEntry {
  readonly path: string;
  readonly purpose: string;
}

export interface NotesArchitecture {
  readonly folderTree: readonly ArchitectureFolderEntry[];
  readonly requestLifecycle: string;
}

export interface ReadFirstEntry {
  readonly path: string;
  readonly why: string;
  readonly readTime: string;
}

export interface GlossaryEntry {
  readonly term: string;
  readonly definition: string;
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
  readonly model?: string;
  readonly branch?: string;
  readonly commitSha?: string;
  readonly filesAnalyzed?: number;
  readonly source: RepoSource;
  readonly tldr?: NotesTldr;
  readonly architecture?: NotesArchitecture;
  readonly readFirst?: readonly ReadFirstEntry[];
  readonly glossary?: readonly GlossaryEntry[];
  readonly gaps?: readonly string[];
  readonly partialNote?: string;
  readonly sections: readonly NoteSection[];
  readonly qas: readonly InterviewQA[];
}
