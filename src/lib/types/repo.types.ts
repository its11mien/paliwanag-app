export type RepoSource = "demo" | "live";

export type ExcludedNoiseCategory =
  | "dependencies"
  | "git_metadata"
  | "lockfiles"
  | "images_media"
  | "build_output"
  | "binary_or_minified"
  | "low_signal";

export interface ExtractedFileImport {
  readonly specifier: string;
  readonly kind: "import" | "type_import" | "dynamic_import";
}

export interface RepoFile {
  readonly path: string;
  readonly size: number;
  readonly signalReason: string;
  readonly estimatedTokens: number;
  readonly content?: string;
  readonly extractedImports?: readonly ExtractedFileImport[];
}

export interface ExcludedNoiseGroup {
  readonly category: ExcludedNoiseCategory;
  readonly count: number;
  readonly samplePaths: readonly string[];
}

export interface ScannedRepo {
  readonly owner: string;
  readonly name: string;
  readonly url: string;
  readonly isPrivate: boolean;
  readonly defaultBranch: string;
  readonly commitSha?: string;
  readonly highSignalFiles: readonly RepoFile[];
  readonly excludedNoise: readonly ExcludedNoiseGroup[];
  readonly skippedFiles?: readonly string[];
  readonly allTreePaths?: readonly string[];
  readonly totalFilesScanned: number;
  readonly queuedTokens: number;
  readonly tokenBudgetCap: number;
  readonly isTruncated: boolean;
  readonly source: RepoSource;
}
