import { parseJsTsImports } from "@/lib/github/fileMap.github";
import { redactSecretsInText } from "@/lib/github/secrets.github";
import type { RepoFile, ScannedRepo } from "@/lib/types/repo.types";

export const OMISSION_MARKER = "[... omitted ...]";

const CHARS_PER_TOKEN = 4;
const DEFAULT_PAYLOAD_TOKEN_CAP = 15_000;
export const MAX_PAYLOAD_TOKENS_PER_FILE = 1_200;
const MAX_PAYLOAD_CHARS_PER_FILE = MAX_PAYLOAD_TOKENS_PER_FILE * CHARS_PER_TOKEN;
const PRESERVED_COMMENT_PATTERN = /\b(TODO|FIXME|WHY|HACK)\b/i;
const LICENSE_KEYWORD_PATTERN =
  /\b(copyright|spdx-license-identifier|licensed under|mit license|apache license|all rights reserved|permission is hereby granted)\b/i;

const C_STYLE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".go",
  ".rs",
  ".java",
  ".kt",
  ".cs",
  ".c",
  ".cpp",
  ".h",
  ".hpp",
  ".swift",
  ".dart",
  ".php",
]);

const HASH_COMMENT_EXTENSIONS = new Set([
  ".py",
  ".rb",
  ".sh",
  ".yml",
  ".yaml",
  ".toml",
]);

const SQL_COMMENT_EXTENSIONS = new Set([".sql"]);

const getLowerExt = (filePath: string): string => {
  const lower = filePath.toLowerCase();
  const dot = lower.lastIndexOf(".");
  return dot > 0 ? lower.slice(dot) : "";
};

const isReadmePath = (filePath: string): boolean => {
  const name = filePath.split("/").pop() ?? "";
  return /^readme(\.[a-z0-9]+)?$/i.test(name);
};

export const estimateTextTokens = (text: string): number =>
  Math.max(1, Math.ceil(text.length / CHARS_PER_TOKEN));

/**
 * Extracts only the first section of a README (title + intro before the first
 * level-2 heading, or first 40 non-empty lines if there are no level-2 headings).
 */
export const extractReadmeFirstSection = (content: string): string => {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const kept: string[] = [];
  let sawContent = false;
  let truncated = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (sawContent && /^##\s+/.test(trimmed)) {
      truncated = true;
      break;
    }
    if (trimmed.length === 0) {
      continue;
    }
    kept.push(line);
    sawContent = true;
    if (kept.length >= 40) {
      truncated = lines.length > kept.length;
      break;
    }
  }

  if (truncated) {
    kept.push(OMISSION_MARKER);
  }
  return kept.join("\n");
};

const stripHashOrSqlComments = (
  content: string,
  prefix: "#" | "--",
): string => {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let inLeadingLicense = true;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length === 0) {
      continue;
    }

    if (trimmed.startsWith(prefix)) {
      if (inLeadingLicense && LICENSE_KEYWORD_PATTERN.test(trimmed)) {
        continue;
      }
      if (PRESERVED_COMMENT_PATTERN.test(trimmed)) {
        inLeadingLicense = false;
        out.push(line);
      }
      continue;
    }

    inLeadingLicense = false;
    out.push(line);
  }

  return out.join("\n");
};

type LexState =
  | "normal"
  | "singleQuote"
  | "doubleQuote"
  | "template"
  | "lineComment"
  | "blockComment";

/**
 * Tokenizer-based stripper for C-family / JS / TS / Go / Rust / Java / C# files.
 * Respects single quotes, double quotes, and template literals (including `${...}`),
 * so comment-like sequences inside strings are never stripped.
 * Removes blank lines, license headers, and whole-line comments while preserving
 * `TODO`, `FIXME`, `WHY`, and `HACK` comments.
 */
export const stripCStyleNoise = (content: string): string => {
  const normalized = content.replace(/\r\n/g, "\n");
  const n = normalized.length;

  let state: LexState = "normal";
  const templateBraceDepths: number[] = [];

  // Track per-line tokens: whether the line has any non-comment code, and raw line text.
  const resultLines: string[] = [];
  let lineBuffer = "";
  let lineHasCode = false;
  let blockCommentBuffer = "";
  let blockCommentStartedLineClean = false;

  const flushLine = () => {
    const trimmed = lineBuffer.trim();
    if (trimmed.length > 0) {
      if (lineHasCode) {
        resultLines.push(lineBuffer);
      } else if (
        PRESERVED_COMMENT_PATTERN.test(trimmed) &&
        !LICENSE_KEYWORD_PATTERN.test(trimmed)
      ) {
        resultLines.push(lineBuffer);
      }
    }
    lineBuffer = "";
    lineHasCode = false;
  };

  let i = 0;
  while (i < n) {
    const ch = normalized[i];
    const next = i + 1 < n ? normalized[i + 1] : "";

    if (state === "normal") {
      if (ch === "\n") {
        flushLine();
        i += 1;
        continue;
      }

      if (ch === "/" && next === "/") {
        state = "lineComment";
        lineBuffer += "//";
        i += 2;
        continue;
      }

      if (ch === "/" && next === "*") {
        state = "blockComment";
        blockCommentBuffer = "/*";
        blockCommentStartedLineClean = !lineHasCode && lineBuffer.trim() === "";
        i += 2;
        continue;
      }

      if (ch === "'") {
        state = "singleQuote";
        lineHasCode = true;
        lineBuffer += ch;
        i += 1;
        continue;
      }

      if (ch === '"') {
        state = "doubleQuote";
        lineHasCode = true;
        lineBuffer += ch;
        i += 1;
        continue;
      }

      if (ch === "`") {
        state = "template";
        lineHasCode = true;
        lineBuffer += ch;
        i += 1;
        continue;
      }

      if (ch === "{" && templateBraceDepths.length > 0) {
        templateBraceDepths[templateBraceDepths.length - 1] += 1;
      } else if (ch === "}" && templateBraceDepths.length > 0) {
        templateBraceDepths[templateBraceDepths.length - 1] -= 1;
        if (templateBraceDepths[templateBraceDepths.length - 1] === 0) {
          templateBraceDepths.pop();
          state = "template";
          lineHasCode = true;
          lineBuffer += ch;
          i += 1;
          continue;
        }
      }

      if (ch !== " " && ch !== "\t") {
        lineHasCode = true;
      }
      lineBuffer += ch;
      i += 1;
      continue;
    }

    if (state === "singleQuote") {
      if (ch === "\\" && i + 1 < n) {
        lineBuffer += ch + next;
        i += 2;
        continue;
      }
      if (ch === "\n") {
        flushLine();
        state = "normal";
        i += 1;
        continue;
      }
      lineBuffer += ch;
      if (ch === "'") {
        state = "normal";
      }
      i += 1;
      continue;
    }

    if (state === "doubleQuote") {
      if (ch === "\\" && i + 1 < n) {
        lineBuffer += ch + next;
        i += 2;
        continue;
      }
      if (ch === "\n") {
        flushLine();
        state = "normal";
        i += 1;
        continue;
      }
      lineBuffer += ch;
      if (ch === '"') {
        state = "normal";
      }
      i += 1;
      continue;
    }

    if (state === "template") {
      if (ch === "\\" && i + 1 < n) {
        lineBuffer += ch + next;
        i += 2;
        continue;
      }
      if (ch === "$" && next === "{") {
        templateBraceDepths.push(1);
        state = "normal";
        lineBuffer += "${";
        i += 2;
        continue;
      }
      if (ch === "\n") {
        // Multi-line template literal: preserve every line as code
        lineHasCode = true;
        flushLine();
        lineHasCode = true;
        i += 1;
        continue;
      }
      lineBuffer += ch;
      if (ch === "`") {
        state = "normal";
      }
      i += 1;
      continue;
    }

    if (state === "lineComment") {
      if (ch === "\n") {
        flushLine();
        state = "normal";
        i += 1;
        continue;
      }
      lineBuffer += ch;
      i += 1;
      continue;
    }

    // state === "blockComment"
    if (ch === "*" && next === "/") {
      blockCommentBuffer += "*/";
      i += 2;
      state = "normal";

      const isWholeLineBlock =
        blockCommentStartedLineClean &&
        (i >= n || normalized[i] === "\n" || normalized[i] === "\r");

      if (isWholeLineBlock) {
        const shouldKeep =
          PRESERVED_COMMENT_PATTERN.test(blockCommentBuffer) &&
          !LICENSE_KEYWORD_PATTERN.test(blockCommentBuffer);
        if (shouldKeep) {
          for (const commentLine of blockCommentBuffer.split("\n")) {
            if (commentLine.trim().length > 0) {
              resultLines.push(commentLine);
            }
          }
        }
        lineBuffer = "";
        lineHasCode = false;
      } else {
        // Inline block comment on a code line — keep it intact
        lineBuffer += blockCommentBuffer;
      }
      blockCommentBuffer = "";
      continue;
    }

    blockCommentBuffer += ch;
    i += 1;
  }

  flushLine();
  return resultLines.join("\n");
};

export const stripCodeNoise = (content: string, filePath: string): string => {
  if (!content.trim()) {
    return "";
  }

  if (isReadmePath(filePath)) {
    return extractReadmeFirstSection(content);
  }

  const ext = getLowerExt(filePath);
  if (C_STYLE_EXTENSIONS.has(ext)) {
    return stripCStyleNoise(content);
  }
  if (HASH_COMMENT_EXTENSIONS.has(ext)) {
    return stripHashOrSqlComments(content, "#");
  }
  if (SQL_COMMENT_EXTENSIONS.has(ext)) {
    return stripHashOrSqlComments(content, "--");
  }

  // Fallback for JSON/MD/config: strip blank lines only
  return content
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .join("\n");
};

/**
 * Truncates text strictly on whole-line boundaries (never mid-line) and
 * appends `[... omitted ...]` on its own line when any lines are omitted.
 */
export const truncateLinesToBudget = (
  text: string,
  maxChars: number,
): { readonly text: string; readonly truncated: boolean } => {
  if (text.length <= maxChars) {
    return { text, truncated: false };
  }

  const lines = text.split("\n");
  const markerReserve = OMISSION_MARKER.length + 1;
  const targetChars = Math.max(0, maxChars - markerReserve);
  const kept: string[] = [];
  let usedChars = 0;

  for (const line of lines) {
    const addition = kept.length === 0 ? line.length : line.length + 1;
    if (kept.length > 0 && usedChars + addition > targetChars) {
      break;
    }
    kept.push(line);
    usedChars += addition;
    if (usedChars >= targetChars) {
      break;
    }
  }

  if (kept.length >= lines.length) {
    return { text, truncated: false };
  }

  kept.push(OMISSION_MARKER);
  return { text: kept.join("\n"), truncated: true };
};

export interface TransformedFileResult {
  readonly text: string;
  readonly truncated: boolean;
  readonly estimatedTokens: number;
}

export const transformFileForPrompt = (
  file: RepoFile,
  maxChars?: number,
): TransformedFileResult => {
  const raw = file.content?.trim() ? redactSecretsInText(file.content).text : "";
  if (!raw) {
    return {
      text: "[Content omitted or empty]",
      truncated: false,
      estimatedTokens: estimateTextTokens("[Content omitted or empty]"),
    };
  }

  const stripped = stripCodeNoise(raw, file.path);
  const bounded =
    typeof maxChars === "number" && maxChars > 0
      ? truncateLinesToBudget(stripped, maxChars)
      : { text: stripped, truncated: false };

  return {
    text: bounded.text,
    truncated: bounded.truncated,
    estimatedTokens: estimateTextTokens(bounded.text),
  };
};

const computeImportInDegree = (
  files: readonly RepoFile[],
): Map<string, number> => {
  const inDegree = new Map<string, number>();
  const pathSet = new Set(files.map((f) => f.path));

  for (const file of files) {
    if (!file.content) {
      continue;
    }
    const ext = getLowerExt(file.path);
    if (!C_STYLE_EXTENSIONS.has(ext)) {
      continue;
    }

    const imports = parseJsTsImports(file.content);
    for (const imp of imports) {
      const normalized = imp.specifier.replace(/^@\//, "src/");
      for (const candidatePath of pathSet) {
        if (
          candidatePath !== file.path &&
          (candidatePath === normalized ||
            candidatePath.startsWith(`${normalized}.`) ||
            candidatePath.endsWith(`/${normalized}`) ||
            candidatePath.includes(`/${normalized}.`))
        ) {
          inDegree.set(candidatePath, (inDegree.get(candidatePath) ?? 0) + 1);
          break;
        }
      }
    }
  }

  return inDegree;
};

export interface PreparedRepoPayload {
  readonly promptText: string;
  readonly transformedByPath: ReadonlyMap<string, string>;
  readonly includedPaths: readonly string[];
  readonly skippedPaths: readonly string[];
  readonly estimatedTokens: number;
  readonly isTruncated: boolean;
}

/**
 * Prepares the lean, stripped, budget-capped repository payload sent to AI providers.
 * Boosts most-imported files behind entry points, strips comments/blank lines safely,
 * never cuts mid-line, and tracks exact transformed text per file for dual-pass
 * evidence validation.
 */
export const buildTransformedRepoPayload = (
  repo: ScannedRepo,
  tokenBudgetCapOverride?: number,
): PreparedRepoPayload => {
  const budgetCap = Math.min(
    tokenBudgetCapOverride ?? repo.tokenBudgetCap,
    DEFAULT_PAYLOAD_TOKEN_CAP,
  );
  const inDegree = computeImportInDegree(repo.highSignalFiles);

  // Preserve entry points at the front; boost heavily imported files next
  const orderedFiles = [...repo.highSignalFiles].sort((a, b) => {
    const aEntry = a.signalReason.toLowerCase().includes("entry point") ? 1 : 0;
    const bEntry = b.signalReason.toLowerCase().includes("entry point") ? 1 : 0;
    if (aEntry !== bEntry) {
      return bEntry - aEntry;
    }
    const aImports = inDegree.get(a.path) ?? 0;
    const bImports = inDegree.get(b.path) ?? 0;
    if (aImports !== bImports && (aImports >= 2 || bImports >= 2)) {
      return bImports - aImports;
    }
    return 0;
  });

  const transformedByPath = new Map<string, string>();
  const includedPaths: string[] = [];
  const skippedPaths: string[] = [];
  const fileBlocks: string[] = [];

  const headerLines = [
    `Repository: ${repo.owner}/${repo.name} (${repo.url})`,
    `Default branch: ${repo.defaultBranch}`,
    ...(repo.commitSha ? [`Commit SHA: ${repo.commitSha}`] : []),
  ];
  // Reserve overhead for the summary metadata and numbered file index so the
  // final assembled promptText stays strictly within `budgetCap` (<= 15,000).
  const estimatedIndexOverhead = Math.min(
    1_200,
    120 + orderedFiles.length * 14,
  );
  let usedTokens =
    estimateTextTokens(headerLines.join("\n")) + estimatedIndexOverhead;
  let anyTruncated = repo.isTruncated;

  for (const file of orderedFiles) {
    const remainingTokens = budgetCap - usedTokens;
    if (remainingTokens < 80) {
      skippedPaths.push(file.path);
      anyTruncated = true;
      continue;
    }

    const fileIndex = includedPaths.length;
    const headerLine = `--- FILE [${fileIndex}]: ${file.path} (${file.signalReason}) ---`;
    const headerTokens = estimateTextTokens(headerLine);
    const maxBodyChars = Math.min(
      MAX_PAYLOAD_CHARS_PER_FILE,
      Math.max(200, (remainingTokens - headerTokens) * CHARS_PER_TOKEN),
    );

    const transformed = transformFileForPrompt(file, maxBodyChars);
    if (transformed.truncated) {
      anyTruncated = true;
    }

    transformedByPath.set(file.path, transformed.text);
    includedPaths.push(file.path);
    fileBlocks.push(`${headerLine}\n${transformed.text}`);
    usedTokens += headerTokens + transformed.estimatedTokens;
  }

  const buildSummary = () => {
    const numberedIndexLines = includedPaths.map(
      (path, idx) => `  ${idx}: ${path}`,
    );
    const summaryLines = [
      ...headerLines,
      `High-signal files queued: ${includedPaths.length} of ${repo.totalFilesScanned} total files`,
      `Token budget used: ${Math.min(usedTokens, budgetCap)} / ${budgetCap}${anyTruncated ? " (truncated)" : ""}`,
      ...(skippedPaths.length > 0
        ? [`Skipped due to token cap: ${skippedPaths.join(", ")}`]
        : []),
      ...(numberedIndexLines.length > 0
        ? ["Numbered file index (for dataFlow node `f`):", ...numberedIndexLines]
        : []),
      "",
      ...fileBlocks,
    ];
    return summaryLines.join("\n");
  };

  let promptText = buildSummary();
  // Hard guarantee: never exceed budgetCap even with long skipped path lists
  while (estimateTextTokens(promptText) > budgetCap && fileBlocks.length > 1) {
    fileBlocks.pop();
    const removedPath = includedPaths.pop();
    if (removedPath) {
      transformedByPath.delete(removedPath);
      skippedPaths.push(removedPath);
      anyTruncated = true;
    }
    promptText = buildSummary();
  }

  return {
    promptText,
    transformedByPath,
    includedPaths,
    skippedPaths,
    estimatedTokens: Math.min(budgetCap, estimateTextTokens(promptText)),
    isTruncated: anyTruncated,
  };
};
