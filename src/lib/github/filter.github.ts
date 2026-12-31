import type {
  ExcludedNoiseCategory,
  ExcludedNoiseGroup,
  RepoFile,
} from "@/lib/types/repo.types";

export const DEFAULT_TOKEN_BUDGET_CAP = 15_000;
export const MAX_SELECTED_FILES = 25;
export const MAX_TOKENS_PER_FILE = 3_500;
export const MAX_PAYLOAD_TOKENS_PER_FILE = 1_200;
const HIGH_PRIORITY_OVERSIZED_THRESHOLD = 80;

const DEFAULT_MAX_SAMPLE_PATHS = 5;
const CHARS_PER_TOKEN = 4;

export interface GitHubTreeEntry {
  readonly path: string;
  readonly size?: number;
  readonly type?: string;
}

export interface FilterGitHubTreeOptions {
  readonly tokenBudgetCap?: number;
  readonly maxSelectedFiles?: number;
  readonly maxTokensPerFile?: number;
  readonly maxSamplePaths?: number;
}

export interface FilterGitHubTreeResult {
  readonly highSignalFiles: readonly RepoFile[];
  readonly excludedNoise: readonly ExcludedNoiseGroup[];
  readonly totalFilesScanned: number;
  readonly queuedTokens: number;
  readonly tokenBudgetCap: number;
  readonly maxSelectedFiles: number;
  readonly budgetSkippedCount: number;
  readonly budgetSkippedPaths: readonly string[];
  readonly oversizedSkippedCount: number;
  readonly oversizedSkippedPaths: readonly string[];
  readonly isTruncated: boolean;
}

export interface ScoredCandidate {
  readonly file: RepoFile;
  readonly priority: number;
  readonly depth: number;
  readonly diversityBucket: string;
}

const GIT_DIRS = new Set([".git"]);

const DEPENDENCY_DIRS = new Set([
  "node_modules",
  "vendor",
  ".pnp",
  ".venv",
  "venv",
  "__pycache__",
  ".pytest_cache",
  "pods",
  ".gradle",
  ".m2",
  "bower_components",
]);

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
  "bin",
  "obj",
  ".cache",
  ".parcel-cache",
  ".output",
  "storybook-static",
]);

const TEST_OR_FIXTURE_DIRS = new Set([
  "__tests__",
  "tests",
  "test",
  "spec",
  "fixtures",
  "mocks",
  "__mocks__",
  "__snapshots__",
]);

const LOCKFILE_NAMES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "bun.lock",
  "bun.lockb",
  "cargo.lock",
  "poetry.lock",
  "pipfile.lock",
  "flake.lock",
  "mix.lock",
  "packages.lock.json",
  "pubspec.lock",
  "gradle.lockfile",
  "composer.lock",
  "gemfile.lock",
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

const STYLE_EXTENSIONS = new Set([".css", ".scss", ".sass", ".less"]);

const PRODUCTION_SOURCE_EXTENSIONS = new Set([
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
  ".cs",
  ".rb",
  ".php",
  ".swift",
  ".dart",
  ".cpp",
  ".c",
  ".h",
  ".hpp",
]);

const READABLE_DOC_OR_CONFIG_EXTENSIONS = new Set([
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
  ".ini",
  ".csproj",
  ".xml",
]);

const MANIFEST_NAMES = new Set([
  "package.json",
  "pyproject.toml",
  "requirements.txt",
  "setup.py",
  "cargo.toml",
  "go.mod",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "gemfile",
  "composer.json",
  "pubspec.yaml",
  "mix.exs",
  "cmakelists.txt",
  "makefile",
]);

const SCHEMA_EXTENSIONS = new Set([".prisma", ".sql", ".graphql", ".gql"]);
const SCHEMA_DIRS = new Set(["schema", "schemas", "migrations", "alembic"]);

const CORE_LOGIC_DIRS = new Set([
  "routes",
  "api",
  "controllers",
  "services",
  "usecases",
  "domain",
  "core",
  "queue",
  "workers",
  "viewmodel",
  "lib",
]);

const TEST_FILENAME_PATTERNS = [
  /\.test\.[^./]+$/i,
  /\.spec\.[^./]+$/i,
  /\.stories\.[^./]+$/i,
  /^setupTests\.[jt]sx?$/i,
  /^(?:vitest|jest)\.setup\.[^./]+$/i,
  /_test\.go$/i,
  /^test_.*\.py$/i,
  /_test\.py$/i,
  /_spec\.rb$/i,
  /Test\.java$/,
  /Tests\.cs$/,
];

const FRAMEWORK_BOILERPLATE_FILENAME_PATTERNS = [
  /^(?:robots|sitemap)\.[jt]s$/i,
  /^(?:loading|not-found|error|global-error)\.[jt]sx?$/i,
  /^cn\.utils\.[jt]s$/i,
  /^ui\.types\.ts$/i,
];

const GENERATED_FILENAME_PATTERNS = [
  /\.min\.(js|css)$/i,
  /\.generated\.[^./]+$/i,
  /\.gen\.[^./]+$/i,
  /\.pb\.go$/i,
  /_pb2\.py$/i,
  /\.snap$/i,
  /\.bundle\.js$/i,
];

const SECRET_FILENAME_PATTERNS = [
  /^\.env(\..+)?$/i,
  /\.pem$/i,
  /\.key$/i,
  /^id_(rsa|dsa|ecdsa|ed25519)(\.pub)?$/i,
  /^credentials\.json$/i,
  /^\.npmrc$/i,
  /^\.netrc$/i,
];

const LICENSE_FILENAME_PATTERN = /^license(\.[^./]+)?$/i;
const WORKFLOW_PATH_PATTERN = /^\.github\/workflows\/.+\.ya?ml$/i;

const BOILERPLATE_FILENAME_PATTERNS = [
  /\.constants\.ts$/i,
  /\.styles\.ts$/i,
];

const ENTRY_POINT_FILENAME_PATTERNS = [
  // JS/TS entry points
  /^(page|layout|route|main|app|server|index|worker)\.(ts|tsx|js|jsx|mts|cts|mjs|cjs)$/i,
  // Python
  /^(main|app|wsgi|asgi|manage)\.py$/i,
  // Go
  /^main\.go$/i,
  // Java / Kotlin
  /^(Application|Main)\.(java|kt)$/,
  // C#
  /^(Program|Startup)\.cs$/,
  // PHP
  /^artisan$/i,
];

const ENTRY_POINT_PATH_PATTERNS = [
  /^cmd\/[^/]+\/main\.go$/i,
  /^src\/(main|lib)\.rs$/i,
  /^config\/routes\.rb$/i,
  /^routes\/[^/]+\.php$/i,
];

const CONFIG_FILENAME_PATTERNS = [
  /^next\.config\./i,
  /^vite\.config\./i,
  /^tsconfig.*\.json$/i,
  /^wrangler\.(toml|json|jsonc)$/i,
  /^alembic\.ini$/i,
  /^dockerfile$/i,
  /^docker-compose.*\.ya?ml$/i,
];

export const estimateTokens = (sizeInBytes: number): number =>
  Math.max(1, Math.ceil(Math.max(0, sizeInBytes) / CHARS_PER_TOKEN));

const normalizeRepoPath = (rawPath: string): string =>
  rawPath.replace(/\\/g, "/").replace(/^\/+/, "").replace(/\/+/g, "/");

const getExtension = (fileNameLower: string): string => {
  if (fileNameLower.endsWith(".env.example")) {
    return ".env.example";
  }
  const lastDot = fileNameLower.lastIndexOf(".");
  return lastDot > 0 ? fileNameLower.slice(lastDot) : "";
};

const isDemoOrSamplePath = (lowerPath: string): boolean =>
  lowerPath.startsWith("demo/") ||
  lowerPath.startsWith("samples/") ||
  lowerPath.startsWith("lib/demo/") ||
  lowerPath.includes("/lib/demo/") ||
  lowerPath.includes("/demo/") ||
  lowerPath.includes("/samples/");

const isTestPath = (
  dirSegments: readonly string[],
  fileName: string,
): boolean =>
  dirSegments.some((segment) => TEST_OR_FIXTURE_DIRS.has(segment)) ||
  TEST_FILENAME_PATTERNS.some((pattern) => pattern.test(fileName));

const classifyExcludedNoise = (
  normalizedPath: string,
  options: { readonly keepTests?: boolean; readonly keepWorkflows?: boolean } = {},
): ExcludedNoiseCategory | null => {
  const segments = normalizedPath.split("/").filter(Boolean);
  const lowerSegments = segments.map((segment) => segment.toLowerCase());
  const fileName = segments[segments.length - 1] ?? "";
  const lowerName = lowerSegments[lowerSegments.length - 1] ?? "";
  const dirSegments = lowerSegments.slice(0, -1);
  const lowerPath = normalizedPath.toLowerCase();

  if (dirSegments.some((segment) => GIT_DIRS.has(segment)) || lowerName === ".git") {
    return "git_metadata";
  }

  if (dirSegments.some((segment) => DEPENDENCY_DIRS.has(segment))) {
    return "dependencies";
  }

  if (
    dirSegments.some(
      (segment) => BUILD_DIRS.has(segment) || segment.endsWith(".egg-info"),
    )
  ) {
    return "build_output";
  }

  if (LOCKFILE_NAMES.has(lowerName)) {
    return "lockfiles";
  }

  const ext = getExtension(lowerName);

  if (IMAGE_MEDIA_EXTENSIONS.has(ext)) {
    return "images_media";
  }

  if (SECRET_FILENAME_PATTERNS.some((pattern) => pattern.test(fileName))) {
    return "low_signal";
  }

  if (LICENSE_FILENAME_PATTERN.test(fileName)) {
    return "low_signal";
  }

  if (
    !options.keepWorkflows &&
    WORKFLOW_PATH_PATTERN.test(normalizedPath)
  ) {
    return "low_signal";
  }

  if (
    lowerName === ".ds_store" ||
    BINARY_EXTENSIONS.has(ext) ||
    GENERATED_FILENAME_PATTERNS.some((pattern) => pattern.test(fileName))
  ) {
    return "binary_or_minified";
  }

  // Tests, specs, fixtures, mocks, stories (kept only if repo is mainly tests)
  if (!options.keepTests && isTestPath(dirSegments, fileName)) {
    return "low_signal";
  }

  // Boilerplate styling, pure constants, and demo/sample fixtures
  if (
    STYLE_EXTENSIONS.has(ext) ||
    BOILERPLATE_FILENAME_PATTERNS.some((pattern) => pattern.test(lowerName)) ||
    isDemoOrSamplePath(lowerPath)
  ) {
    return "low_signal";
  }

  return null;
};

const computeDiversityBucket = (normalizedPath: string): string => {
  const segments = normalizedPath.split("/").filter(Boolean);
  if (segments.length <= 1) {
    return "__root__";
  }
  if (segments.length === 2) {
    return segments[0].toLowerCase();
  }
  return `${segments[0].toLowerCase()}/${segments[1].toLowerCase()}`;
};

export const scoreHighSignalFile = (
  normalizedPath: string,
  size: number,
): ScoredCandidate | null => {
  const segments = normalizedPath.split("/").filter(Boolean);
  const fileName = segments[segments.length - 1] ?? "";
  const lowerName = fileName.toLowerCase();
  const dirSegments = segments.slice(0, -1).map((segment) => segment.toLowerCase());
  const ext = getExtension(lowerName);
  const depth = segments.length;

  let priority = 0;
  let signalReason = "";

  // Tier 1 (100): Ecosystem Manifests
  if (MANIFEST_NAMES.has(lowerName) || ext === ".csproj") {
    priority = 100;
    signalReason = "Package manifest and dependency graph";
  }
  // Tier 2 (95): Documentation (README first section only when sent to AI)
  else if (/^(readme|architecture)(\.[a-z0-9]+)?$/i.test(fileName)) {
    priority = 95;
    signalReason = "Project overview documentation";
  }
  // Tier 3 (90): Entry Points
  else if (
    ENTRY_POINT_FILENAME_PATTERNS.some((pattern) => pattern.test(fileName)) ||
    ENTRY_POINT_PATH_PATTERNS.some((pattern) => pattern.test(normalizedPath))
  ) {
    priority = 90;
    signalReason = "Entry point or application bootstrap";
  }
  // Tier 4 (85): Data Schemas & Migrations
  else if (
    SCHEMA_EXTENSIONS.has(ext) ||
    dirSegments.some((segment) => SCHEMA_DIRS.has(segment))
  ) {
    priority = 85;
    signalReason = "Data schema or migration";
  }
  // Tier 9 (20): Framework boilerplate & tiny utility/type files (demoted below core logic)
  else if (
    FRAMEWORK_BOILERPLATE_FILENAME_PATTERNS.some((pattern) =>
      pattern.test(fileName),
    )
  ) {
    priority = 20;
    signalReason = "Framework boilerplate or utility";
  }
  // Tier 8 (30): Small UI-only types or presentational components
  else if (
    /\.types\.ts$/i.test(lowerName) &&
    !dirSegments.includes("lib")
  ) {
    priority = 30;
    signalReason = "UI type definitions";
  } else if (
    dirSegments.includes("components") &&
    (ext === ".tsx" || ext === ".jsx")
  ) {
    priority = 30;
    signalReason = "Presentational UI component";
  }
  // Tier 5 (80): Core Architecture & Business Logic (lib/, viewmodel/, services/, api/, etc.)
  else if (
    dirSegments.some((segment) => CORE_LOGIC_DIRS.has(segment)) &&
    (PRODUCTION_SOURCE_EXTENSIONS.has(ext) ||
      READABLE_DOC_OR_CONFIG_EXTENSIONS.has(ext))
  ) {
    priority = 80;
    signalReason = "Core architecture or business logic";
  }
  // Tier 6 (55): Core Config & Workflows (when kept)
  else if (
    CONFIG_FILENAME_PATTERNS.some((pattern) => pattern.test(fileName)) ||
    WORKFLOW_PATH_PATTERN.test(normalizedPath)
  ) {
    priority = 55;
    signalReason = "Core configuration";
  }
  // Tier 7 (45): General Production Source (views, hooks, helpers)
  else if (
    PRODUCTION_SOURCE_EXTENSIONS.has(ext) ||
    READABLE_DOC_OR_CONFIG_EXTENSIONS.has(ext)
  ) {
    priority = 45;
    signalReason = "Production source implementation";
  } else {
    return null;
  }

  return {
    priority,
    depth,
    diversityBucket: computeDiversityBucket(normalizedPath),
    file: {
      path: normalizedPath,
      size,
      signalReason,
      estimatedTokens: estimateTokens(size),
    },
  };
};

const compareCandidates = (a: ScoredCandidate, b: ScoredCandidate): number => {
  if (b.priority !== a.priority) {
    return b.priority - a.priority;
  }
  if (a.depth !== b.depth) {
    return a.depth - b.depth;
  }
  return a.file.path.localeCompare(b.file.path);
};

/**
 * Applies architectural diversity as a tie-breaker strictly within each priority
 * tier, round-robining across directory buckets while preserving deterministic
 * `(depth ASC, path ASC)` order inside each bucket.
 */
const orderWithTierDiversity = (
  sortedCandidates: readonly ScoredCandidate[],
): ScoredCandidate[] => {
  const result: ScoredCandidate[] = [];
  let cursor = 0;

  while (cursor < sortedCandidates.length) {
    const tierPriority = sortedCandidates[cursor].priority;
    const tierItems: ScoredCandidate[] = [];
    while (
      cursor < sortedCandidates.length &&
      sortedCandidates[cursor].priority === tierPriority
    ) {
      tierItems.push(sortedCandidates[cursor]);
      cursor += 1;
    }

    // Group items in this tier by diversityBucket, preserving deterministic order
    const buckets = new Map<string, ScoredCandidate[]>();
    for (const item of tierItems) {
      const existing = buckets.get(item.diversityBucket);
      if (existing) {
        existing.push(item);
      } else {
        buckets.set(item.diversityBucket, [item]);
      }
    }

    // Round-robin across buckets so one narrow directory never crowds out others
    const bucketQueues = Array.from(buckets.values());
    let remaining = tierItems.length;
    let roundIndex = 0;
    while (remaining > 0) {
      for (const queue of bucketQueues) {
        if (roundIndex < queue.length) {
          result.push(queue[roundIndex]);
          remaining -= 1;
        }
      }
      roundIndex += 1;
    }
  }

  return result;
};

export const filterGitHubTree = (
  entries: readonly GitHubTreeEntry[],
  options: FilterGitHubTreeOptions = {},
): FilterGitHubTreeResult => {
  const tokenBudgetCap = Math.max(
    1,
    options.tokenBudgetCap ?? DEFAULT_TOKEN_BUDGET_CAP,
  );
  const maxSelectedFiles = Math.max(
    1,
    options.maxSelectedFiles ?? MAX_SELECTED_FILES,
  );
  const maxTokensPerFile = Math.max(
    1,
    options.maxTokensPerFile ?? MAX_TOKENS_PER_FILE,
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

  // Detect whether this repository is primarily workflows or tests so we don't
  // discard the actual subject of a CI-action or test-suite repo.
  let prodSourceCount = 0;
  let workflowFileCount = 0;
  let testFileCount = 0;
  for (const entry of entries) {
    if (entry.type && entry.type !== "blob") {
      continue;
    }
    const norm = normalizeRepoPath(entry.path);
    if (!norm) {
      continue;
    }
    const segs = norm.split("/").filter(Boolean);
    const fname = segs[segs.length - 1] ?? "";
    const lowerDirs = segs.slice(0, -1).map((s) => s.toLowerCase());
    if (WORKFLOW_PATH_PATTERN.test(norm)) {
      workflowFileCount += 1;
    } else if (isTestPath(lowerDirs, fname)) {
      testFileCount += 1;
    } else if (PRODUCTION_SOURCE_EXTENSIONS.has(getExtension(fname.toLowerCase()))) {
      prodSourceCount += 1;
    }
  }
  const keepWorkflows = prodSourceCount < 2 && workflowFileCount > 0;
  const keepTests = prodSourceCount < 2 && testFileCount > 0 && workflowFileCount === 0;

  const seenPaths = new Set<string>();
  const candidates: ScoredCandidate[] = [];
  const oversizedSkippedPaths: string[] = [];
  const budgetSkippedPaths: string[] = [];
  let totalFilesScanned = 0;

  for (const entry of entries) {
    if (entry.type && entry.type !== "blob") {
      continue;
    }

    const normalizedPath = normalizeRepoPath(entry.path);
    if (!normalizedPath || seenPaths.has(normalizedPath)) {
      continue;
    }
    seenPaths.add(normalizedPath);

    totalFilesScanned += 1;
    const noiseCategory = classifyExcludedNoise(normalizedPath, {
      keepTests,
      keepWorkflows,
    });
    if (noiseCategory) {
      recordNoise(noiseCategory, normalizedPath);
      continue;
    }

    const candidate = scoreHighSignalFile(normalizedPath, entry.size ?? 0);
    if (!candidate) {
      recordNoise("low_signal", normalizedPath);
      continue;
    }

    if (
      candidate.priority < HIGH_PRIORITY_OVERSIZED_THRESHOLD &&
      candidate.file.estimatedTokens > maxTokensPerFile
    ) {
      oversizedSkippedPaths.push(normalizedPath);
      recordNoise("low_signal", normalizedPath);
      continue;
    }

    candidates.push(candidate);
  }

  candidates.sort(compareCandidates);
  const orderedCandidates = orderWithTierDiversity(candidates);

  const highSignalFiles: RepoFile[] = [];
  let queuedTokens = 0;
  let budgetSkippedCount = 0;
  let isTruncated = oversizedSkippedPaths.length > 0;

  for (const candidate of orderedCandidates) {
    const budgetedTokens = Math.min(
      candidate.file.estimatedTokens,
      MAX_PAYLOAD_TOKENS_PER_FILE,
    );
    if (
      highSignalFiles.length >= maxSelectedFiles ||
      queuedTokens + budgetedTokens > tokenBudgetCap
    ) {
      isTruncated = true;
      budgetSkippedCount += 1;
      budgetSkippedPaths.push(candidate.file.path);
      recordNoise("low_signal", candidate.file.path);
      continue;
    }

    highSignalFiles.push(candidate.file);
    queuedTokens += budgetedTokens;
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
    maxSelectedFiles,
    budgetSkippedCount,
    budgetSkippedPaths,
    oversizedSkippedCount: oversizedSkippedPaths.length,
    oversizedSkippedPaths,
    isTruncated,
  };
};
