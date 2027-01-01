import type {
  ConfidenceTag,
  DataFlowGraph,
  NoteItem,
  ReadFirstEntry,
} from "@/lib/types/notes.types";
import type { RepoFile } from "@/lib/types/repo.types";
import type { JobLifecycleSummary } from "@/shared/components/DataFlowDiagram/dataFlowLayout.utils";

export type ExplorerAdapterId = "request_flow" | "file_map";

export type ExplorerTone = "blue" | "emerald" | "amber" | "violet" | "neutral";

export type ExplorerIconKey =
  | "client"
  | "api"
  | "database"
  | "worker"
  | "queue"
  | "retry"
  | "service"
  | "folder"
  | "file";

export type ExplorerEdgeKind =
  | "flow"
  | "branch"
  | "retry"
  | "error"
  | "inferred"
  | "import"
  | "type_import"
  | "dynamic_import"
  | "shares_table"
  | "framework"
  | "navigates";

export type ExplorerReadingLevel = "simple" | "technical";
export type ExplorerFileGroupBy = "folder" | "layer";
export type ExplorerNodeState =
  | "found_in_code"
  | "inferred"
  | "external"
  | "not_scanned";

export interface ExplorerGroup {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly tone: ExplorerTone;
  readonly iconKey: ExplorerIconKey;
  readonly fileCount?: number;
}

export interface ExplorerGroupSummary {
  readonly id: string;
  readonly label: string;
  readonly fileCount: number;
  readonly topFiles: readonly string[];
  readonly roleSummary: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ExplorerNode {
  readonly id: string;
  readonly title: string;
  readonly titlePrefix?: string;
  readonly subtitle?: string;
  readonly groupId: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly stepNumber?: number;
  readonly iconKey?: ExplorerIconKey;
  readonly roleTag?: string;
  readonly fanInCount?: number;
  readonly rankBadge?: number;
  readonly nodeState?: ExplorerNodeState;
  readonly isEntry?: boolean;
  readonly isCycle?: boolean;
  readonly isUnscanned?: boolean;
  readonly filePath?: string;
}

export interface ExplorerPoint {
  readonly x: number;
  readonly y: number;
}

export interface ExplorerPillPlacement {
  readonly x: number;
  readonly y: number;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly needsLeader: boolean;
}

export interface ExplorerEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly sourceHandle: "top" | "right" | "bottom" | "left";
  readonly targetHandle: "top" | "right" | "bottom" | "left";
  readonly kind: ExplorerEdgeKind;
  readonly stepNumber?: number;
  readonly label?: string;
  readonly errorTag?: string;
  readonly isCycle?: boolean;
  readonly isInferred?: boolean;
  readonly alwaysShowVerb?: boolean;
  readonly channelOffset: number;
  readonly waypoints: readonly ExplorerPoint[];
  readonly pill?: ExplorerPillPlacement;
}

export interface ExplorerStep {
  readonly id: string;
  readonly index: number;
  readonly title: string;
  readonly plain: string;
  readonly technical: string;
  readonly nodeId: string;
  readonly edgeId?: string;
  readonly isBranch?: boolean;
  readonly dataIn?: Record<string, unknown>;
  readonly dataOut?: Record<string, unknown>;
  readonly changed?: readonly string[];
  readonly linkedFilePath?: string;
}

export interface ExplorerCrossLink {
  readonly targetAdapter: ExplorerAdapterId;
  readonly targetNodeId: string;
  readonly label: string;
}

export interface ExplorerNodeDetail {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly summary: string;
  readonly explanation: string;
  readonly interviewTakeaway?: string;
  readonly codeSnippet?: string;
  readonly codeLanguage?: string;
  readonly fileRef?: string;
  readonly tag?: ConfidenceTag;
  readonly exportsList?: readonly string[];
  readonly importsList?: readonly string[];
  readonly importedByList?: readonly string[];
  readonly whyReadFirst?: string;
  readonly githubUrl?: string;
  readonly crossLinks?: readonly ExplorerCrossLink[];
}

export interface ExplorerLegendItem {
  readonly id: string;
  readonly label: string;
  readonly style: "solid" | "dashed-amber" | "dashed-red" | "dashed-neutral";
}

export interface ExplorerModes {
  readonly supportsReadingLevel: boolean;
  readonly supportsFailurePaths: boolean;
  readonly supportsGroupBy: boolean;
  readonly supportsMostImported: boolean;
  readonly supportsOrderCheck: boolean;
}

export interface ExplorerFallbackListItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly detail: string;
  readonly badge?: string;
  readonly fileRef?: string;
}

export interface ExplorerAdapterOutput {
  readonly id: ExplorerAdapterId;
  readonly label: string;
  readonly stepBarLabel: string;
  readonly nodes: readonly ExplorerNode[];
  readonly edges: readonly ExplorerEdge[];
  readonly groups: readonly ExplorerGroup[];
  readonly steps: readonly ExplorerStep[];
  readonly nodeDetails: Readonly<Record<string, ExplorerNodeDetail>>;
  readonly legend: readonly ExplorerLegendItem[];
  readonly modes: ExplorerModes;
  readonly mermaidSource: string;
  readonly lifecycle?: JobLifecycleSummary | null;
  readonly overflowCount?: number;
  readonly cycleCount?: number;
  readonly unconnectedNodes?: readonly ExplorerNode[];
  readonly groupSummaries?: readonly ExplorerGroupSummary[];
  readonly fallbackList?: {
    readonly heading: string;
    readonly explanation: string;
    readonly items: readonly ExplorerFallbackListItem[];
  };
}

export interface ExplorerInputData {
  readonly repoKey: string;
  readonly repoUrl?: string;
  readonly commitSha?: string;
  readonly defaultBranch?: string;
  readonly dataFlow?: DataFlowGraph;
  readonly fallbackItems?: readonly NoteItem[];
  readonly repoFiles?: readonly RepoFile[];
  readonly allTreePaths?: readonly string[];
  readonly readFirst?: readonly ReadFirstEntry[];
}

export interface ExplorerViewOptions {
  readonly readingLevel: ExplorerReadingLevel;
  readonly showFailurePaths: boolean;
  readonly showLegend: boolean;
  readonly groupBy: ExplorerFileGroupBy;
  readonly showNotScanned: boolean;
  readonly bundleFolderEdges: boolean;
  readonly mostImportedLens: boolean;
  readonly fileMapListView?: boolean;
}

export interface ExplorerViewportState {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}
