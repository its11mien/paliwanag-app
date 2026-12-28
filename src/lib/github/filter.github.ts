import type {
  ExcludedNoiseCategory,
  ExcludedNoiseGroup,
  RepoFile,
} from "@/lib/types/repo.types";

export const DEFAULT_TOKEN_BUDGET_CAP = 40_000;
const DEFAULT_MAX_SAMPLE_PATHS = 5;
const CHARS_PER_TOKEN = 4;

export interface GitHubTreeEntry {
  readonly path: string;
  readonly size?: number;
  readonly type?: string;
}

export interface FilterGitHubTreeOptions {
  readonly tokenBudgetCap?: number;
  readonly maxSamplePaths?: number;
}

export interface FilterGitHubTreeResult {
  readonly highSignalFiles: readonly RepoFile[];
  readonly excludedNoise: readonly ExcludedNoiseGroup[];
  readonly totalFilesScanned: number;
  readonly queuedTokens: number;
  readonly tokenBudgetCap: number;
  readonly isTruncated: boolean;
}

const DEPENDENCY_DIRS = new Set(["node_modules", "vendor", ".pnp"]);
const GIT_DIRS = new Set([".git"]);
const BUILD_DIRS = new Set([
  "dist",
  ".next",
  "out",
  "build",
  "coverage",
  ".turbo",
  ".nuxt",
  ".svelte-kit",
  "target",
  "reports",
]);

const LOCKFILE_NAMES = new Set([
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lockb",
  "bun.lock",
  "composer.lock",
  "cargo.lock",
  "gemfile.lock",
  "poetry.lock",
  "uv.lock",
  "go.sum",
  "podfile.lock",
]);

const IMAGE_MEDIA_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".svg",
  ".ico",
  ".bmp",
  ".avif",
  ".tiff",
  ".mp4",
  ".mov",
  ".webm",
  ".mp3",
  ".wav",
  ".ogg",
  ".flac",
  ".pdf",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".otf",
]);

const BINARY_EXTENSIONS = new Set([
  ".map",
  ".wasm",
  ".zip",
  ".tar",
  ".gz",
  ".tgz",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".jar",
  ".class",
  ".pyc",
  ".sqlite",
  ".db",
]);

const READABLE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".kt",
  ".rb",
  ".php",
  ".cs",
  ".swift",
  ".md",
  ".mdx",
  ".json",
  ".yml",
  ".yaml",
  ".toml",
  ".sql",
  ".prisma",
  ".graphql",
  ".gql",
  ".env.example",
  ".sh",
]);

const MANIFEST_NAMES = new Set([
  "package.json",
  "pyproject.toml",
  "cargo.toml",
  "go.mod",
  "pom.xml",
  "gemfile",
  "composer.json",
  "requirements.txt",
]);

const CONFIG_PATTERNS = [
  /^next\.config\./i,
  /^vite\.config\./i,
  /^vitest\.config\./i,
  /^tsconfig.*\.json$/i,
  /^wrangler\.(toml|json|jsonc)$/i,
  /^dockerfile$/i,
  /^docker-compose.*\.ya?ml$/i,
  /^eslint\.config\./i,
  /^tailwind\.config\./i,
];

const ENTRY_OR_ROUTE_PATTERNS = [
  /(^|\/)(page|layout|route)\.(ts|tsx|js|jsx)$/i,
  /(^|\/)(main|app|server|index|worker|client)\.(ts|tsx|js|jsx|py|go|rs)$/i,
  /(^|\/)(routes|api|queue|workers|viewmodel|controllers|services)\//i,
];

const SCHEMA_PATTERNS = [
  /\.prisma$/i,
  /\.sql$/i,
  /\.graphql$/i,
  /\.gql$/i,
  /(^|\/)(schema|schemas|migrations|models|types)\b/i,
];

export const estimateTokens = (sizeInBytes: number): number =>
  Math.max(1, Math.ceil(Math.max(0, sizeInBytes) / CHARS_PER_TOKEN));

const getExtension = (fileNameLower: string): string => {
  const lastDot = fileNameLower.lastIndexOf(".");
  return lastDot > 0 ? fileNameLower.slice(lastDot) : "";
};

const classifyExcludedNoise = (
  normalizedPath: string,
): ExcludedNoiseCategory | null => {
  const segments = normalizedPath.split("/").filter(Boolean);
  const lowerSegments = segments.map((segment) => segment.toLowerCase());
  const fileName = lowerSegments[lowerSegments.length - 1] ?? "";
  const dirSegments = lowerSegments.slice(0, -1);

  if (dirSegments.some((segment) => GIT_DIRS.has(segment)) || fileName === ".git") {
    return "git_metadata";
  }

  if (dirSegments.some((segment) => DEPENDENCY_DIRS.has(segment))) {
    return "dependencies";
  }

  if (dirSegments.some((segment) => BUILD_DIRS.has(segment))) {
    return "build_output";
  }

  if (LOCKFILE_NAMES.has(fileName)) {
    return "lockfiles";
  }

  const ext = getExtension(fileName);

  if (IMAGE_MEDIA_EXTENSIONS.has(ext)) {
    return "images_media";
  }

  if (
    fileName === ".ds_store" ||
    fileName.endsWith(".min.js") ||
    fileName.endsWith(".min.css") ||
    BINARY_EXTENSIONS.has(ext)
  ) {
    return "binary_or_minified";
  }

  return null;
};

interface ScoredCandidate {
  readonly file: RepoFile;
  readonly priority: number;
  readonly depth: number;
}

const scoreHighSignalFile = (
  normalizedPath: string,
  size: number,
): ScoredCandidate | null => {
  const segments = normalizedPath.split("/").filter(Boolean);
  const fileName = segments[segments.length - 1] ?? "";
  const lowerName = fileName.toLowerCase();
  const ext = getExtension(lowerName);
  const depth = segments.length;

  let priority = 0;
  let signalReason = "";

  if (/^readme(\.[a-z0-9]+)?$/i.test(fileName)) {
    priority = 100;
    signalReason = "Project overview documentation";
  } else if (MANIFEST_NAMES.has(lowerName)) {
    priority = 90;
    signalReason = "Package manifest and dependency graph";
  } else if (SCHEMA_PATTERNS.some((pattern) => pattern.test(normalizedPath))) {
    priority = 85;
    signalReason = "Data schema and domain contracts";
  } else if (
    CONFIG_PATTERNS.some((pattern) => pattern.test(fileName)) ||
    normalizedPath.startsWith(".github/workflows/")
  ) {
    priority = 80;
    signalReason = "Architecture and runtime configuration";
  } else if (
    ENTRY_OR_ROUTE_PATTERNS.some((pattern) => pattern.test(normalizedPath))
  ) {
    priority = 75;
    signalReason = "Entry point, route, or core workflow";
  } else if (READABLE_EXTENSIONS.has(ext) || lowerName === "makefile") {
    priority = 50;
    signalReason = "Source implementation";
  } else {
    return null;
  }

  return {
    priority,
    depth,
    file: {
      path: normalizedPath,
      size,
      signalReason,
      estimatedTokens: estimateTokens(size),
    },
  };
};

export const filterGitHubTree = (
  entries: readonly GitHubTreeEntry[],
  options: FilterGitHubTreeOptions = {},
): FilterGitHubTreeResult => {
  const tokenBudgetCap = Math.max(
    1,
    options.tokenBudgetCap ?? DEFAULT_TOKEN_BUDGET_CAP,
  );
  const maxSamplePaths = Math.max(
    1,
    options.maxSamplePaths ?? DEFAULT_MAX_SAMPLE_PATHS,
  );

  const noiseBuckets = new Map<
    ExcludedNoiseCategory,
    { count: number; samplePaths: string[] }
  >();

  const recordNoise = (category: ExcludedNoiseCategory, filePath: string) => {
    const existing = noiseBuckets.get(category);
    if (existing) {
      existing.count += 1;
      if (existing.samplePaths.length < maxSamplePaths) {
        existing.samplePaths.push(filePath);
      }
      return;
    }

    noiseBuckets.set(category, { count: 1, samplePaths: [filePath] });
  };

  const candidates: ScoredCandidate[] = [];
  let totalFilesScanned = 0;

  for (const entry of entries) {
    if (entry.type && entry.type !== "blob") {
      continue;
    }

    const normalizedPath = entry.path.replace(/^\/+/, "");
    if (!normalizedPath) {
      continue;
    }

    totalFilesScanned += 1;
    const noiseCategory = classifyExcludedNoise(normalizedPath);
    if (noiseCategory) {
      recordNoise(noiseCategory, normalizedPath);
      continue;
    }

    const candidate = scoreHighSignalFile(normalizedPath, entry.size ?? 0);
    if (!candidate) {
      recordNoise("low_signal", normalizedPath);
      continue;
    }

    candidates.push(candidate);
  }

  candidates.sort((a, b) => {
    if (b.priority !== a.priority) {
      return b.priority - a.priority;
    }
    if (a.depth !== b.depth) {
      return a.depth - b.depth;
    }
    return a.file.path.localeCompare(b.file.path);
  });

  const highSignalFiles: RepoFile[] = [];
  let queuedTokens = 0;
  let isTruncated = false;

  for (const candidate of candidates) {
    if (queuedTokens + candidate.file.estimatedTokens > tokenBudgetCap) {
      isTruncated = true;
      recordNoise("low_signal", candidate.file.path);
      continue;
    }

    highSignalFiles.push(candidate.file);
    queuedTokens += candidate.file.estimatedTokens;
  }

  const excludedNoise: ExcludedNoiseGroup[] = Array.from(
    noiseBuckets.entries(),
  )
    .map(([category, bucket]) => ({
      category,
      count: bucket.count,
      samplePaths: bucket.samplePaths,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    highSignalFiles,
    excludedNoise,
    totalFilesScanned,
    queuedTokens,
    tokenBudgetCap,
    isTruncated,
  };
};
