import { extractImportsForFile } from "@/lib/github/fileMap.github";
import {
  DEFAULT_TOKEN_BUDGET_CAP,
  estimateTokens,
  filterGitHubTree,
} from "@/lib/github/filter.github";
import type { GitHubTreeEntry } from "@/lib/github/filter.github";
import { buildTransformedRepoPayload } from "@/lib/github/transform.github";
import { createLibError, PaliwanagLibError } from "@/lib/types/byok.types";
import type { RepoFile, ScannedRepo } from "@/lib/types/repo.types";

const GITHUB_API_BASE = "https://api.github.com";
const ALLOWED_GITHUB_HOSTS = new Set(["github.com", "www.github.com"]);
const OWNER_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const REPO_PATTERN = /^[A-Za-z0-9_.-]+$/;
const CONTENT_FETCH_CONCURRENCY = 6;
const GITHUB_FETCH_TIMEOUT_MS = 20_000;

const combineTimeoutSignal = (
  signal: AbortSignal | undefined,
  timeoutMs: number,
): AbortSignal | undefined => {
  if (typeof AbortSignal === "undefined" || typeof AbortSignal.timeout !== "function") {
    return signal;
  }
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!signal) {
    return timeoutSignal;
  }
  return typeof AbortSignal.any === "function"
    ? AbortSignal.any([signal, timeoutSignal])
    : signal;
};

export interface ParsedGitHubCoordinates {
  readonly owner: string;
  readonly name: string;
  readonly url: string;
}

export interface ScanGitHubRepoOptions {
  readonly url: string;
  readonly token?: string | null;
  readonly tokenBudgetCap?: number;
  readonly signal?: AbortSignal;
}

interface GitHubRepoMetadataResponse {
  readonly name: string;
  readonly owner: { readonly login: string };
  readonly html_url: string;
  readonly private: boolean;
  readonly default_branch: string;
}

interface GitHubTreeResponse {
  readonly sha?: string;
  readonly tree: readonly GitHubTreeEntry[];
  readonly truncated?: boolean;
}

interface GitHubContentResponse {
  readonly content?: string;
  readonly encoding?: string;
}

export const parseGitHubRepoUrl = (rawUrl: string): ParsedGitHubCoordinates => {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw createLibError({
      code: "INVALID_URL",
      message: "Enter a GitHub repository URL like https://github.com/owner/repo.",
      retryable: false,
    });
  }

  const normalizedCandidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(normalizedCandidate);
  } catch {
    throw createLibError({
      code: "INVALID_URL",
      message: "Enter a valid GitHub repository URL like https://github.com/owner/repo.",
      retryable: false,
    });
  }

  if (
    (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
    !ALLOWED_GITHUB_HOSTS.has(parsed.hostname.toLowerCase())
  ) {
    throw createLibError({
      code: "INVALID_URL",
      message: "Only github.com repository URLs are supported.",
      retryable: false,
    });
  }

  const segments = parsed.pathname
    .replace(/\/+$/, "")
    .split("/")
    .filter(Boolean);

  if (segments.length !== 2) {
    throw createLibError({
      code: "INVALID_URL",
      message: "Repository URL must include both owner and repository name.",
      retryable: false,
    });
  }

  const owner = segments[0];
  const name = segments[1].replace(/\.git$/i, "");

  if (
    !OWNER_PATTERN.test(owner) ||
    !REPO_PATTERN.test(name) ||
    name === "." ||
    name === ".."
  ) {
    throw createLibError({
      code: "INVALID_URL",
      message: "Repository owner or name contains unsupported characters.",
      retryable: false,
    });
  }

  return {
    owner,
    name,
    url: `https://github.com/${owner}/${name}`,
  };
};

const buildHeaders = (token?: string | null): HeadersInit => {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
  };

  const trimmedToken = token?.trim();
  if (trimmedToken) {
    headers.Authorization = `Bearer ${trimmedToken}`;
  }

  return headers;
};

const isAbortError = (error: unknown): boolean =>
  error instanceof Error && error.name === "AbortError";

const decodeBase64Utf8 = (encoded: string): string => {
  const cleaned = encoded.replace(/\s+/g, "");
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
};

const formatResetTime = (resetHeader: string | null): string | null => {
  if (!resetHeader) {
    return null;
  }
  const epochSeconds = Number(resetHeader);
  if (!Number.isFinite(epochSeconds) || epochSeconds <= 0) {
    return null;
  }
  try {
    return new Date(epochSeconds * 1000).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return null;
  }
};

const parseRetryAfterSeconds = (retryAfterHeader: string | null): number | null => {
  if (!retryAfterHeader) {
    return null;
  }
  const trimmed = retryAfterHeader.trim();
  if (!trimmed) {
    return null;
  }
  const numericSeconds = Number(trimmed);
  if (Number.isFinite(numericSeconds) && numericSeconds >= 0) {
    return Math.ceil(numericSeconds);
  }
  const parsedDate = Date.parse(trimmed);
  if (Number.isFinite(parsedDate)) {
    const diffSeconds = Math.ceil((parsedDate - Date.now()) / 1000);
    return diffSeconds > 0 ? diffSeconds : 0;
  }
  return null;
};

const formatRetryAfterPhrase = (seconds: number | null): string => {
  if (seconds === null) {
    return "";
  }
  if (seconds < 60) {
    return ` Wait about ${Math.max(1, seconds)} seconds before retrying.`;
  }
  const minutes = Math.ceil(seconds / 60);
  return ` Wait about ${minutes} ${minutes === 1 ? "minute" : "minutes"} before retrying.`;
};

const mapGitHubHttpError = (
  response: Response,
  hasToken: boolean,
): PaliwanagLibError => {
  const rateLimitRemaining = response.headers.get("x-ratelimit-remaining");
  const resetTime = formatResetTime(response.headers.get("x-ratelimit-reset"));
  const retryAfterSeconds = parseRetryAfterSeconds(
    response.headers.get("retry-after"),
  );
  const resetSuffix = resetTime ? ` Resets around ${resetTime}.` : "";
  const retrySuffix = formatRetryAfterPhrase(retryAfterSeconds);
  const timingHint = retrySuffix || resetSuffix;

  const isRateLimited =
    response.status === 429 ||
    (response.status === 403 &&
      (rateLimitRemaining === "0" || retryAfterSeconds !== null));

  if (isRateLimited) {
    return createLibError({
      code: "RATE_LIMITED",
      message: hasToken
        ? `GitHub API rate limit reached for this token.${timingHint} Try again after the limit resets.`
        : `GitHub's unauthenticated limit (60 requests/hour per IP—shared on public Wi-Fi, school networks, and VPNs) was reached.${timingHint} Add a fine-grained, read-only token scoped to Public repositories only to raise this to 5,000 requests/hour.`,
      retryable: true,
    });
  }

  if (response.status === 409) {
    return createLibError({
      code: "EMPTY_REPO",
      message:
        "This repository is empty and has no committed files to analyze yet.",
      retryable: false,
    });
  }

  if (response.status === 401) {
    return createLibError({
      code: "PRIVATE_REPO_UNAUTHORIZED",
      message:
        "GitHub rejected the provided token. Check that it is valid, has read access, and has not expired.",
      retryable: false,
    });
  }

  if (response.status === 403) {
    return createLibError({
      code: "PRIVATE_REPO_UNAUTHORIZED",
      message: hasToken
        ? "This token does not have read access to the repository. Grant Contents: Read permission and retry."
        : 'Access denied by GitHub. If this is a private repository, expand "Private repo? Add a token" and retry.',
      retryable: false,
    });
  }

  if (response.status === 404) {
    return createLibError({
      code: "REPO_NOT_FOUND",
      message: hasToken
        ? "Repository not found or your token lacks access. Double-check the URL and token permissions."
        : 'Repository not found. Check the URL spelling, or if it is private, expand "Private repo? Add a token" and retry.',
      retryable: false,
    });
  }

  return createLibError({
    code: "NETWORK_ERROR",
    message: `GitHub API request failed with status ${response.status}. Try again in a moment.`,
    retryable: response.status >= 500,
  });
};

const fetchGitHubJson = async <T>(
  endpoint: string,
  token?: string | null,
  signal?: AbortSignal,
): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "GET",
      headers: buildHeaders(token),
      signal: combineTimeoutSignal(signal, GITHUB_FETCH_TIMEOUT_MS),
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw createLibError({
        code: "ABORTED",
        message: "Repository scan was cancelled.",
        retryable: true,
      });
    }

    const isOffline =
      typeof navigator !== "undefined" && navigator.onLine === false;

    throw createLibError({
      code: "NETWORK_ERROR",
      message: isOffline
        ? "You appear to be offline. Reconnect to the internet and try scanning again."
        : "Unable to reach api.github.com. Check your network connection and retry.",
      retryable: true,
    });
  }

  if (!response.ok) {
    throw mapGitHubHttpError(response, Boolean(token?.trim()));
  }

  return (await response.json()) as T;
};

const encodeFilePath = (filePath: string): string =>
  filePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

const fetchFileContent = async (
  owner: string,
  name: string,
  branch: string,
  file: RepoFile,
  token?: string | null,
  signal?: AbortSignal,
): Promise<RepoFile> => {
  const endpoint = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/contents/${encodeFilePath(file.path)}?ref=${encodeURIComponent(branch)}`;
  const payload = await fetchGitHubJson<GitHubContentResponse>(
    endpoint,
    token,
    signal,
  );

  if (!payload.content || payload.encoding !== "base64") {
    return file;
  }

  const decoded = decodeBase64Utf8(payload.content);
  const extractedImports = extractImportsForFile(file.path, decoded);
  return {
    ...file,
    content: decoded,
    ...(extractedImports.length > 0 ? { extractedImports } : {}),
    estimatedTokens: estimateTokens(decoded.length),
  };
};

export const scanGitHubRepo = async ({
  url,
  token,
  tokenBudgetCap = DEFAULT_TOKEN_BUDGET_CAP,
  signal,
}: ScanGitHubRepoOptions): Promise<ScannedRepo> => {
  const coords = parseGitHubRepoUrl(url);

  const metadata = await fetchGitHubJson<GitHubRepoMetadataResponse>(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(coords.owner)}/${encodeURIComponent(coords.name)}`,
    token,
    signal,
  );

  const defaultBranch = metadata.default_branch;

  const treeResponse = await fetchGitHubJson<GitHubTreeResponse>(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(metadata.owner.login)}/${encodeURIComponent(metadata.name)}/git/trees/${encodeURIComponent(defaultBranch)}?recursive=1`,
    token,
    signal,
  );

  const filtered = filterGitHubTree(treeResponse.tree ?? [], {
    tokenBudgetCap,
  });

  if (filtered.totalFilesScanned === 0) {
    throw createLibError({
      code: "EMPTY_REPO",
      message:
        "This repository has no readable files on its default branch yet.",
      retryable: false,
    });
  }

  const hydratedFiles: RepoFile[] = [];
  for (
    let index = 0;
    index < filtered.highSignalFiles.length;
    index += CONTENT_FETCH_CONCURRENCY
  ) {
    const batch = filtered.highSignalFiles.slice(
      index,
      index + CONTENT_FETCH_CONCURRENCY,
    );
    const resolvedBatch = await Promise.all(
      batch.map((file) =>
        fetchFileContent(
          metadata.owner.login,
          metadata.name,
          defaultBranch,
          file,
          token,
          signal,
        ),
      ),
    );
    hydratedFiles.push(...resolvedBatch);
  }

  const skippedFiles = [
    ...filtered.oversizedSkippedPaths,
    ...filtered.budgetSkippedPaths,
  ];
  const allTreePaths = (treeResponse.tree ?? [])
    .filter((entry) => !entry.type || entry.type === "blob")
    .map((entry) => entry.path);

  const baseScannedRepo: ScannedRepo = {
    owner: metadata.owner.login,
    name: metadata.name,
    url: metadata.html_url || coords.url,
    isPrivate: Boolean(metadata.private),
    defaultBranch,
    ...(treeResponse.sha ? { commitSha: treeResponse.sha } : {}),
    highSignalFiles: hydratedFiles,
    excludedNoise: filtered.excludedNoise,
    ...(skippedFiles.length > 0 ? { skippedFiles } : {}),
    ...(allTreePaths.length > 0 ? { allTreePaths } : {}),
    totalFilesScanned: filtered.totalFilesScanned,
    queuedTokens: 0,
    tokenBudgetCap: filtered.tokenBudgetCap,
    isTruncated: filtered.isTruncated || Boolean(treeResponse.truncated),
    source: "live",
  };

  // Match /files token meter directly to the transformed AI payload (<= 15,000)
  const preparedPayload = buildTransformedRepoPayload(
    baseScannedRepo,
    filtered.tokenBudgetCap,
  );

  return {
    ...baseScannedRepo,
    queuedTokens: preparedPayload.estimatedTokens,
    isTruncated: baseScannedRepo.isTruncated || preparedPayload.isTruncated,
  };
};
