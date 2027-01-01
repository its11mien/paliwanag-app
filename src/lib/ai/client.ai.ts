import { getCachedNotes, setCachedNotes } from "@/lib/ai/cache.ai";
import { validateNotesEvidence } from "@/lib/ai/evidence.validator";
import {
  getProviderEndpoint,
  getProviderModelConfig,
  PROMPT_VERSION,
} from "@/lib/ai/models.ai";
import {
  isOverviewSectionWhyInvalid,
  isOverviewWhyValid,
} from "@/lib/ai/why.validator";
import { buildTransformedRepoPayload } from "@/lib/github/transform.github";
import { createLibError, PaliwanagLibError } from "@/lib/types/byok.types";
import type {
  AiErrorKind,
  AiProvider,
  GenerationRequest,
  LibErrorCode,
} from "@/lib/types/byok.types";
import type {
  ArchitectureFolderEntry,
  ConfidenceTag,
  DataFlowEdgeItem,
  DataFlowEdgeType,
  DataFlowGraph,
  DataFlowNodeItem,
  DataFlowNodeKind,
  EvidenceRef,
  GeneratedNotes,
  GlossaryEntry,
  InterviewQA,
  NoteItem,
  NoteSection,
  NotesArchitecture,
  NotesTldr,
  QADifficulty,
  ReadFirstEntry,
  StructuredNoteSectionKey,
} from "@/lib/types/notes.types";
import type { ScannedRepo } from "@/lib/types/repo.types";

const REQUIRED_SECTION_KEYS: readonly StructuredNoteSectionKey[] = [
  "overview",
  "stack",
  "data_flow",
  "trade_offs",
];

const DEFAULT_SECTION_TITLES: Record<StructuredNoteSectionKey, string> = {
  overview: "What — Project Overview",
  stack: "How — Architecture & Stack",
  data_flow: "How — Core Data Flow",
  trade_offs: "Why — Key Trade-Offs & Decisions",
};

const AI_FETCH_TIMEOUT_MS = 90_000;
const MAX_RETRY_ATTEMPTS = 3;
const MAX_RETRY_AFTER_WAIT_MS = 30_000;
const RETRYABLE_HTTP_STATUSES = new Set([408, 500, 502, 503, 504, 529]);
const QUOTA_BILLING_PATTERN =
  /insufficient_quota|spend\s*limit|spend\s*cap|billing|credit|per[\s-]day|daily\s*quota|quota\s*exceeded|payment\s*required/i;

const defaultSleep = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const err = new Error("Aborted");
      err.name = "AbortError";
      reject(err);
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, Math.max(0, ms));
    const onAbort = () => {
      clearTimeout(timer);
      const err = new Error("Aborted");
      err.name = "AbortError";
      reject(err);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });

export const computeRetryDelayMs = (
  attemptIndex: number,
  randomFn: () => number = Math.random,
): number => {
  const cap = Math.min(8_000, 1_000 * 2 ** Math.max(0, attemptIndex));
  return Math.floor(randomFn() * cap);
};

export const parseRetryAfterMs = (headers: Headers): number | undefined => {
  const msHeader = headers.get("retry-after-ms")?.trim();
  if (msHeader) {
    const parsedMs = Number(msHeader);
    if (Number.isFinite(parsedMs) && parsedMs >= 0) {
      return Math.ceil(parsedMs);
    }
  }

  const retryAfter = headers.get("retry-after")?.trim();
  if (!retryAfter) {
    return undefined;
  }
  const numericSeconds = Number(retryAfter);
  if (Number.isFinite(numericSeconds) && numericSeconds >= 0) {
    return Math.ceil(numericSeconds * 1_000);
  }
  const parsedDate = Date.parse(retryAfter);
  if (Number.isFinite(parsedDate)) {
    return Math.max(0, parsedDate - Date.now());
  }
  return undefined;
};

export const getProviderModelName = (
  provider: AiProvider,
  modelOverride?: string,
): string => modelOverride ?? getProviderModelConfig(provider).primaryModel;

export const buildSynthesisSystemPrompt = (): string =>
  [
    "You are Paliwanag, an expert technical interview coach.",
    "Analyze ONLY the repository files supplied in the user prompt and produce concise, accurate What / How / Why interview talking points.",
    "Strict rules:",
    '1. Every claim and Q&A MUST carry a "tag" of either "found_in_code" (directly supported by a supplied file; include exact "fileRef" and an exact verbatim snippet in "evidence.snippet" when possible) or "inferred" (reasonable engineering deduction not explicitly proven in the files).',
    "2. Never fabricate files, snippets, metrics, or behavior that contradict the code.",
    "3. Return ONLY valid JSON (no markdown commentary) with this shape:",
    '{ "tldr": { "oneLiner": string, "pitch30s": string }, "architecture": { "folderTree": [ { "path": string, "purpose": string } ], "requestLifecycle": string }, "readFirst": [ { "path": string, "why": string, "readTime": string } ], "glossary": [ { "term": string, "definition": string } ], "gaps": [ string ], "sections": [ { "key": "overview" | "stack" | "data_flow" | "trade_offs", "title": string, "summary": string, "items": [ { "title": string, "detail": string, "fileRef"?: string, "tag": "found_in_code" | "inferred", "alternativeConsidered"?: string, "whatYouGiveUp"?: string, "whatWouldChangeNext"?: string, "evidence"?: { "fileRef": string, "lineStart"?: number, "lineEnd"?: number, "snippet"?: string } } ], "dataFlow"?: { "lanes": [ string ], "nodes": [ { "id": string, "l": number, "k": "actor" | "ui" | "logic" | "store" | "external", "t": string, "f"?: number, "d": string } ], "edges": [ { "a": string, "b": string, "v": string, "type": "main" | "branch" | "error", "q": string } ] } } ], "qas": [ { "id": string, "question": string, "shortAnswer30s"?: string, "answer": string, "followUp"?: string, "difficulty"?: "Foundational" | "Intermediate" | "Deep-dive", "fileRef"?: string, "tag": "found_in_code" | "inferred", "evidence"?: { "fileRef": string, "lineStart"?: number, "lineEnd"?: number, "snippet"?: string } } ] }',
    '4. Include all 4 sections ("overview", "stack", "data_flow", "trade_offs") and 10 high-signal interview Q&As in "qas". For "overview", provide 3 items in order (WHAT, HOW, WHY): the 3rd item (WHY) MUST state a genuine engineering rationale (1-2 sentences from an engineer\'s point of view explaining why this design/decision is right or what problem it avoids—never start with "What" and never repeat the overview summary). For "data_flow", emit the compact "dataFlow" graph tracing from a real user action to its outputs, including real branches and failure paths: aim for 8–15 nodes ONLY if the code supports it (never pad or invent nodes); define 3–5 dynamic "lanes" named for this repo\'s actual domains (max 3 words each—never use hardcoded "API / Worker" defaults on static apps); set "f" to the exact 0-based numeric index from the numbered file index (only "actor" and "external" nodes may omit "f"); keep "d" to <=12 words; emit at most 20 edges, each with a concise verb "v", "type" ("main" | "branch" | "error"), and a short exact code quote "q" from the file that makes the call or navigation.',
  ].join("\n");

export const buildRepoContextPrompt = (repo: ScannedRepo): string =>
  buildTransformedRepoPayload(repo).promptText;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isConfidenceTag = (value: unknown): value is ConfidenceTag =>
  value === "found_in_code" || value === "inferred";

const VALID_DIFFICULTIES: readonly QADifficulty[] = [
  "Foundational",
  "Intermediate",
  "Deep-dive",
];

const isQADifficulty = (value: unknown): value is QADifficulty =>
  typeof value === "string" &&
  VALID_DIFFICULTIES.includes(value as QADifficulty);

const nonEmptyString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : undefined;

const positiveInt = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : undefined;

const stripCodeFences = (raw: string): string => {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
};

const VALID_NODE_KINDS: readonly DataFlowNodeKind[] = [
  "client",
  "api",
  "database",
  "worker",
  "queue",
  "retry",
  "service",
  "actor",
  "ui",
  "logic",
  "store",
  "external",
];

const VALID_EDGE_TYPES: readonly DataFlowEdgeType[] = [
  "main",
  "branch",
  "error",
];

const isDataFlowNodeKind = (value: unknown): value is DataFlowNodeKind =>
  typeof value === "string" &&
  VALID_NODE_KINDS.includes(value as DataFlowNodeKind);

const isDataFlowEdgeType = (value: unknown): value is DataFlowEdgeType =>
  typeof value === "string" &&
  VALID_EDGE_TYPES.includes(value as DataFlowEdgeType);

const MAX_DATA_FLOW_EDGES = 20;

const parseEvidenceRef = (raw: unknown): EvidenceRef | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const fileRef = nonEmptyString(raw.fileRef);
  if (!fileRef) {
    return undefined;
  }
  const lineStart = positiveInt(raw.lineStart);
  const lineEnd = positiveInt(raw.lineEnd);
  const snippet = nonEmptyString(raw.snippet);
  return {
    fileRef,
    ...(lineStart !== undefined ? { lineStart } : {}),
    ...(lineEnd !== undefined ? { lineEnd } : {}),
    ...(snippet ? { snippet } : {}),
  };
};

const parseTldr = (raw: unknown): NotesTldr | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const oneLiner = nonEmptyString(raw.oneLiner);
  const pitch30s = nonEmptyString(raw.pitch30s);
  if (!oneLiner && !pitch30s) {
    return undefined;
  }
  return {
    oneLiner: oneLiner ?? pitch30s ?? "",
    pitch30s: pitch30s ?? oneLiner ?? "",
  };
};

const parseArchitecture = (raw: unknown): NotesArchitecture | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const folderTree: ArchitectureFolderEntry[] = Array.isArray(raw.folderTree)
    ? raw.folderTree
        .map((entry) => {
          if (!isRecord(entry)) {
            return null;
          }
          const path = nonEmptyString(entry.path);
          const purpose = nonEmptyString(entry.purpose);
          return path && purpose ? { path, purpose } : null;
        })
        .filter((entry): entry is ArchitectureFolderEntry => entry !== null)
    : [];
  const requestLifecycle = nonEmptyString(raw.requestLifecycle) ?? "";
  if (folderTree.length === 0 && !requestLifecycle) {
    return undefined;
  }
  return { folderTree, requestLifecycle };
};

const parseReadFirst = (raw: unknown): readonly ReadFirstEntry[] | undefined => {
  if (!Array.isArray(raw)) {
    return undefined;
  }
  const entries = raw
    .map((entry) => {
      if (!isRecord(entry)) {
        return null;
      }
      const path = nonEmptyString(entry.path);
      const why = nonEmptyString(entry.why);
      const readTime = nonEmptyString(entry.readTime) ?? "3 min";
      return path && why ? { path, why, readTime } : null;
    })
    .filter((entry): entry is ReadFirstEntry => entry !== null);
  return entries.length > 0 ? entries : undefined;
};

const parseGlossary = (raw: unknown): readonly GlossaryEntry[] | undefined => {
  if (!Array.isArray(raw)) {
    return undefined;
  }
  const entries = raw
    .map((entry) => {
      if (!isRecord(entry)) {
        return null;
      }
      const term = nonEmptyString(entry.term);
      const definition = nonEmptyString(entry.definition);
      return term && definition ? { term, definition } : null;
    })
    .filter((entry): entry is GlossaryEntry => entry !== null);
  return entries.length > 0 ? entries : undefined;
};

const parseGaps = (raw: unknown): readonly string[] | undefined => {
  if (!Array.isArray(raw)) {
    return undefined;
  }
  const entries = raw
    .map((entry) => nonEmptyString(entry))
    .filter((entry): entry is string => entry !== undefined);
  return entries.length > 0 ? entries : undefined;
};

const normalizeRepoPath = (value: string): string =>
  value.trim().replace(/^\.\/+/, "").replace(/^\/+/, "");

const resolveIndexedFilePath = (
  candidate: unknown,
  indexedFilePaths: readonly string[],
): string | undefined => {
  if (typeof candidate === "number") {
    if (
      Number.isInteger(candidate) &&
      candidate >= 0 &&
      candidate < indexedFilePaths.length
    ) {
      return indexedFilePaths[candidate];
    }
    return undefined;
  }

  if (typeof candidate !== "string") {
    return undefined;
  }

  const trimmed = candidate.trim();
  if (!trimmed) {
    return undefined;
  }

  // Accept stringified numeric indices (e.g. "3") emitted by compact models
  if (/^\d+$/.test(trimmed)) {
    const idx = Number(trimmed);
    if (
      Number.isInteger(idx) &&
      idx >= 0 &&
      idx < indexedFilePaths.length
    ) {
      return indexedFilePaths[idx];
    }
    return undefined;
  }

  const normalized = normalizeRepoPath(trimmed);
  if (!normalized) {
    return undefined;
  }

  if (indexedFilePaths.length === 0) {
    return normalized;
  }

  // 1. Exact normalized path match
  const exactMatch = indexedFilePaths.find(
    (p) => normalizeRepoPath(p) === normalized,
  );
  if (exactMatch) {
    return exactMatch;
  }

  // 2. Case-insensitive exact match
  const lower = normalized.toLowerCase();
  const ciMatch = indexedFilePaths.find(
    (p) => normalizeRepoPath(p).toLowerCase() === lower,
  );
  if (ciMatch) {
    return ciMatch;
  }

  // 3. Unique path-suffix match (e.g. "worker.ts" -> "src/queue/worker.ts")
  const suffixMatches = indexedFilePaths.filter((p) => {
    const normP = normalizeRepoPath(p).toLowerCase();
    return normP === lower || normP.endsWith(`/${lower}`);
  });
  if (suffixMatches.length === 1) {
    return suffixMatches[0];
  }

  return undefined;
};

const resolveCompactLane = (
  rawLane: unknown,
  lanes: readonly string[],
): string | undefined => {
  if (lanes.length === 0) {
    return typeof rawLane === "string" && rawLane.trim()
      ? rawLane.trim()
      : undefined;
  }
  if (
    typeof rawLane === "number" &&
    Number.isInteger(rawLane) &&
    rawLane >= 0 &&
    rawLane < lanes.length
  ) {
    return lanes[rawLane];
  }
  if (typeof rawLane === "string") {
    const trimmed = rawLane.trim();
    if (/^\d+$/.test(trimmed)) {
      const idx = Number(trimmed);
      if (idx >= 0 && idx < lanes.length) {
        return lanes[idx];
      }
    }
    const named = lanes.find((l) => l.toLowerCase() === trimmed.toLowerCase());
    if (named) {
      return named;
    }
  }
  return lanes[0];
};

const parseDataFlowNode = (
  raw: unknown,
  lanes: readonly string[],
  indexedFilePaths: readonly string[],
): DataFlowNodeItem | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const id = nonEmptyString(raw.id) ?? "";
  // Support both compact schema ({ t, d, k, l, f }) and legacy schema ({ title, summary, kind, fileRef })
  const isCompact =
    typeof raw.t === "string" ||
    typeof raw.k === "string" ||
    typeof raw.l === "number" ||
    raw.f !== undefined;

  if (isCompact) {
    const title = nonEmptyString(raw.t) ?? nonEmptyString(raw.title) ?? "";
    if (!id || !title) {
      return null;
    }

    const kind = isDataFlowNodeKind(raw.k)
      ? raw.k
      : isDataFlowNodeKind(raw.kind)
        ? raw.kind
        : "logic";

    // Accept numeric f indices, stringified numeric indices, and matching file-path strings.
    // Never drop a valid titled node solely because `f` is missing or unresolved.
    const fileRef =
      resolveIndexedFilePath(raw.f, indexedFilePaths) ??
      resolveIndexedFilePath(raw.fileRef, indexedFilePaths);

    const summary =
      nonEmptyString(raw.d) ??
      nonEmptyString(raw.summary) ??
      fileRef ??
      title;
    const lane = resolveCompactLane(raw.l ?? raw.lane, lanes);

    return {
      id,
      title,
      subtitle:
        fileRef ??
        (kind === "external"
          ? "External service"
          : kind === "actor"
            ? "User"
            : undefined),
      kind,
      ...(lane ? { lane } : {}),
      summary,
      explanation: summary,
      interviewTakeaway: "",
      ...(fileRef ? { fileRef } : {}),
      tag: fileRef ? "found_in_code" : "inferred",
    };
  }

  const title = nonEmptyString(raw.title) ?? "";
  if (!id || !title) {
    return null;
  }

  const fileRef =
    resolveIndexedFilePath(raw.fileRef, indexedFilePaths) ??
    nonEmptyString(raw.fileRef);
  const summary = nonEmptyString(raw.summary) ?? fileRef ?? title;
  const explanation = nonEmptyString(raw.explanation) ?? summary;
  const interviewTakeaway = nonEmptyString(raw.interviewTakeaway) ?? "";

  const subtitle = nonEmptyString(raw.subtitle);
  const kind = isDataFlowNodeKind(raw.kind) ? raw.kind : undefined;
  const lane = nonEmptyString(raw.lane);
  const codeSnippet = nonEmptyString(raw.codeSnippet);
  const codeLanguage = nonEmptyString(raw.codeLanguage);
  const tag = isConfidenceTag(raw.tag) ? raw.tag : undefined;

  return {
    id,
    title,
    ...(subtitle ? { subtitle } : {}),
    ...(kind ? { kind } : {}),
    ...(lane ? { lane } : {}),
    summary,
    explanation,
    ...(codeSnippet ? { codeSnippet } : {}),
    ...(codeLanguage ? { codeLanguage } : {}),
    interviewTakeaway,
    ...(fileRef ? { fileRef } : {}),
    ...(tag ? { tag } : {}),
  };
};

const parseDataFlowEdge = (
  raw: unknown,
  nodeIds: Set<string>,
  index: number,
): DataFlowEdgeItem | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const source = nonEmptyString(raw.a) ?? nonEmptyString(raw.source) ?? "";
  const target = nonEmptyString(raw.b) ?? nonEmptyString(raw.target) ?? "";
  if (
    !source ||
    !target ||
    source === target ||
    !nodeIds.has(source) ||
    !nodeIds.has(target)
  ) {
    return null;
  }

  const id = nonEmptyString(raw.id) ?? `edge-${index + 1}`;
  const label = nonEmptyString(raw.v) ?? nonEmptyString(raw.label);
  const edgeType = isDataFlowEdgeType(raw.type)
    ? raw.type
    : isDataFlowEdgeType(raw.edgeType)
      ? raw.edgeType
      : undefined;
  const quote = nonEmptyString(raw.q) ?? nonEmptyString(raw.quote);

  return {
    id,
    source,
    target,
    ...(label ? { label } : {}),
    ...(edgeType ? { edgeType } : {}),
    ...(quote ? { quote } : {}),
  };
};

const parseDataFlowGraph = (
  raw: unknown,
  indexedFilePaths: readonly string[] = [],
): DataFlowGraph | undefined => {
  if (!isRecord(raw) || !Array.isArray(raw.nodes)) {
    return undefined;
  }

  const lanes = Array.isArray(raw.lanes)
    ? raw.lanes
        .map((entry) => nonEmptyString(entry))
        .filter((entry): entry is string => Boolean(entry))
        .slice(0, 5)
    : [];

  const parsedNodes = raw.nodes
    .map((node) => parseDataFlowNode(node, lanes, indexedFilePaths))
    .filter((node): node is DataFlowNodeItem => node !== null);

  if (parsedNodes.length === 0) {
    return undefined;
  }

  const nodeIds = new Set(parsedNodes.map((node) => node.id));
  const edges = Array.isArray(raw.edges)
    ? raw.edges
        .map((edge, index) => parseDataFlowEdge(edge, nodeIds, index))
        .filter((edge): edge is DataFlowEdgeItem => edge !== null)
        .slice(0, MAX_DATA_FLOW_EDGES)
    : [];

  // Only prune completely disconnected nodes when there are already >= 4 connected nodes
  const connectedIds = new Set<string>();
  for (const edge of edges) {
    connectedIds.add(edge.source);
    connectedIds.add(edge.target);
  }
  const nodes =
    connectedIds.size >= 4
      ? parsedNodes.filter((node) => connectedIds.has(node.id))
      : parsedNodes;

  if (nodes.length === 0) {
    return undefined;
  }

  const activeLanes =
    lanes.length > 0
      ? lanes.filter((lane) => nodes.some((n) => n.lane === lane))
      : undefined;

  return {
    ...(activeLanes && activeLanes.length > 0 ? { lanes: activeLanes } : {}),
    nodes,
    edges,
  };
};

const parseNoteItem = (raw: unknown): NoteItem | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const title = nonEmptyString(raw.title) ?? "";
  const detail = nonEmptyString(raw.detail) ?? "";
  const evidence = parseEvidenceRef(raw.evidence);
  const fileRef = nonEmptyString(raw.fileRef) ?? evidence?.fileRef;
  const tag: ConfidenceTag = isConfidenceTag(raw.tag) ? raw.tag : "inferred";
  const alternativeConsidered = nonEmptyString(raw.alternativeConsidered);
  const whatYouGiveUp = nonEmptyString(raw.whatYouGiveUp);
  const whatWouldChangeNext = nonEmptyString(raw.whatWouldChangeNext);

  if (!title || !detail) {
    return null;
  }

  return {
    title,
    detail,
    tag,
    ...(fileRef ? { fileRef } : {}),
    ...(evidence ? { evidence } : {}),
    ...(alternativeConsidered ? { alternativeConsidered } : {}),
    ...(whatYouGiveUp ? { whatYouGiveUp } : {}),
    ...(whatWouldChangeNext ? { whatWouldChangeNext } : {}),
  };
};

const parseInterviewQA = (raw: unknown, index: number): InterviewQA | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const question = nonEmptyString(raw.question) ?? "";
  const answer = nonEmptyString(raw.answer) ?? "";
  const id = nonEmptyString(raw.id) ?? `qa-${index + 1}`;
  const evidence = parseEvidenceRef(raw.evidence);
  const fileRef = nonEmptyString(raw.fileRef) ?? evidence?.fileRef;
  const tag: ConfidenceTag = isConfidenceTag(raw.tag) ? raw.tag : "inferred";
  const shortAnswer30s = nonEmptyString(raw.shortAnswer30s);
  const followUp = nonEmptyString(raw.followUp);
  const difficulty = isQADifficulty(raw.difficulty) ? raw.difficulty : undefined;

  if (!question || !answer) {
    return null;
  }

  return {
    id,
    question,
    answer,
    tag,
    ...(shortAnswer30s ? { shortAnswer30s } : {}),
    ...(followUp ? { followUp } : {}),
    ...(difficulty ? { difficulty } : {}),
    ...(fileRef ? { fileRef } : {}),
    ...(evidence ? { evidence } : {}),
  };
};

const extractSectionsAndQAs = (
  parsed: Record<string, unknown>,
  indexedFilePaths: readonly string[] = [],
): {
  readonly sections: readonly NoteSection[];
  readonly qas: readonly InterviewQA[];
} => {
  const sectionMap = new Map<StructuredNoteSectionKey, NoteSection>();
  if (Array.isArray(parsed.sections)) {
    for (const rawSection of parsed.sections) {
      if (!isRecord(rawSection)) {
        continue;
      }

      const key = rawSection.key;
      if (
        typeof key !== "string" ||
        !REQUIRED_SECTION_KEYS.includes(key as StructuredNoteSectionKey)
      ) {
        continue;
      }

      const typedKey = key as StructuredNoteSectionKey;
      const title =
        nonEmptyString(rawSection.title) ?? DEFAULT_SECTION_TITLES[typedKey];
      const summary = nonEmptyString(rawSection.summary) ?? "";
      const items = Array.isArray(rawSection.items)
        ? rawSection.items
            .map(parseNoteItem)
            .filter((item): item is NoteItem => item !== null)
        : [];

      if (items.length > 0) {
        const dataFlow =
          typedKey === "data_flow"
            ? parseDataFlowGraph(rawSection.dataFlow, indexedFilePaths)
            : undefined;

        sectionMap.set(typedKey, {
          key: typedKey,
          title,
          summary,
          items,
          ...(dataFlow ? { dataFlow } : {}),
        });
      }
    }
  }

  const sections = REQUIRED_SECTION_KEYS.map((key) => sectionMap.get(key)).filter(
    (section): section is NoteSection => section !== undefined,
  );

  const qas = Array.isArray(parsed.qas)
    ? parsed.qas
        .map((qa, index) => parseInterviewQA(qa, index))
        .filter((qa): qa is InterviewQA => qa !== null)
        .slice(0, 10)
    : [];

  return { sections, qas };
};

const assembleNotes = (
  parsed: Record<string, unknown>,
  sections: readonly NoteSection[],
  qas: readonly InterviewQA[],
  repo: ScannedRepo,
  provider: AiProvider,
  partialNote?: string,
  modelOverride?: string,
): GeneratedNotes => {
  const tldr = parseTldr(parsed.tldr);
  const architecture = parseArchitecture(parsed.architecture);
  const readFirst = parseReadFirst(parsed.readFirst);
  const glossary = parseGlossary(parsed.glossary);
  const gaps = parseGaps(parsed.gaps);

  return {
    repoFullName: `${repo.owner}/${repo.name}`,
    generatedAt: new Date().toISOString(),
    provider,
    model: getProviderModelName(provider, modelOverride),
    branch: repo.defaultBranch,
    ...(repo.commitSha ? { commitSha: repo.commitSha } : {}),
    filesAnalyzed: repo.highSignalFiles.length,
    source: repo.source,
    ...(tldr ? { tldr } : {}),
    ...(architecture ? { architecture } : {}),
    ...(readFirst ? { readFirst } : {}),
    ...(glossary ? { glossary } : {}),
    ...(gaps ? { gaps } : {}),
    ...(partialNote ? { partialNote } : {}),
    sections,
    qas,
  };
};

export const parseAndValidateNotesJson = (
  rawText: string,
  repo: ScannedRepo,
  provider: AiProvider,
  modelOverride?: string,
  indexedFilePaths?: readonly string[],
): GeneratedNotes => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripCodeFences(rawText));
  } catch {
    throw createLibError({
      code: "INVALID_AI_RESPONSE",
      message: "The AI provider returned malformed JSON. Please retry.",
      retryable: true,
    });
  }

  if (
    !isRecord(parsed) ||
    !Array.isArray(parsed.sections) ||
    !Array.isArray(parsed.qas)
  ) {
    throw createLibError({
      code: "INVALID_AI_RESPONSE",
      message: "The AI response was missing required sections or Q&As.",
      retryable: true,
    });
  }

  const resolvedFilePaths =
    indexedFilePaths ?? repo.highSignalFiles.map((f) => f.path);
  const { sections, qas } = extractSectionsAndQAs(parsed, resolvedFilePaths);

  if (sections.length !== REQUIRED_SECTION_KEYS.length) {
    throw createLibError({
      code: "INVALID_AI_RESPONSE",
      message:
        "The AI response did not include all four required note sections.",
      retryable: true,
    });
  }

  if (qas.length === 0) {
    throw createLibError({
      code: "INVALID_AI_RESPONSE",
      message: "The AI response did not include valid interview Q&As.",
      retryable: true,
    });
  }

  return assembleNotes(parsed, sections, qas, repo, provider, undefined, modelOverride);
};

export const trySalvagePartialNotes = (
  rawText: string,
  repo: ScannedRepo,
  provider: AiProvider,
  modelOverride?: string,
  indexedFilePaths?: readonly string[],
): GeneratedNotes | null => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripCodeFences(rawText));
  } catch {
    return null;
  }

  if (!isRecord(parsed)) {
    return null;
  }

  const resolvedFilePaths =
    indexedFilePaths ?? repo.highSignalFiles.map((f) => f.path);
  const { sections, qas } = extractSectionsAndQAs(parsed, resolvedFilePaths);
  if (sections.length === 0 && qas.length === 0) {
    return null;
  }

  const missingParts: string[] = [];
  if (sections.length < REQUIRED_SECTION_KEYS.length) {
    missingParts.push(
      `${REQUIRED_SECTION_KEYS.length - sections.length} note section(s)`,
    );
  }
  if (qas.length === 0) {
    missingParts.push("interview Q&As");
  }

  const partialNote =
    missingParts.length > 0
      ? `Partial generation: ${missingParts.join(" and ")} could not be parsed from the provider response. Review what was recovered or regenerate.`
      : undefined;

  return assembleNotes(parsed, sections, qas, repo, provider, partialNote, modelOverride);
};

const isAbortError = (error: unknown): boolean =>
  error instanceof Error && error.name === "AbortError";

const extractProviderErrorDetail = async (
  response: Response,
  apiKey: string,
): Promise<string | null> => {
  try {
    const raw = (await response.text()).trim();
    if (!raw) {
      return null;
    }

    let extracted = raw;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isRecord(parsed)) {
        if (isRecord(parsed.error) && typeof parsed.error.message === "string") {
          extracted = parsed.error.message;
        } else if (typeof parsed.message === "string") {
          extracted = parsed.message;
        }
      }
    } catch {
      // Non-JSON error body; keep raw text
    }

    const sanitized = apiKey
      ? extracted.split(apiKey).join("[redacted]")
      : extracted;
    const singleLine = sanitized.replace(/\s+/g, " ").trim();
    return singleLine.length > 240
      ? `${singleLine.slice(0, 237)}...`
      : singleLine;
  } catch {
    return null;
  }
};

export interface ClassifiedProviderError {
  readonly kind: AiErrorKind;
  readonly code: LibErrorCode;
  readonly status?: number;
  readonly retryAfterMs?: number;
  readonly message: string;
  readonly retryable: boolean;
}

export const classifyProviderHttpError = (
  provider: AiProvider,
  status: number,
  detail: string | null,
  headers: Headers,
): ClassifiedProviderError => {
  const detailSuffix = detail ? ` (${detail})` : "";

  if (status === 401 || status === 403) {
    return {
      kind: "auth",
      code: "INVALID_API_KEY",
      status,
      message: `Your ${provider} API key was rejected or expired.${detailSuffix} Double-check the key on /key and try again.`,
      retryable: false,
    };
  }

  if (status === 402) {
    return {
      kind: "quota_billing",
      code: "RATE_LIMITED",
      status,
      message: `Your ${provider} account has no remaining quota or billing credit.${detailSuffix} Check your provider billing dashboard.`,
      retryable: false,
    };
  }

  if (status === 429) {
    if (detail && QUOTA_BILLING_PATTERN.test(detail)) {
      return {
        kind: "quota_billing",
        code: "RATE_LIMITED",
        status,
        message: `Your ${provider} API quota or spend cap is exhausted.${detailSuffix} Check billing or switch providers.`,
        retryable: false,
      };
    }

    const retryAfterMs = parseRetryAfterMs(headers);
    return {
      kind: "rate_limit_temp",
      code: "RATE_LIMITED",
      status,
      retryAfterMs,
      message: `Rate limit reached on ${provider}.${detailSuffix} Wait a moment or switch providers and retry.`,
      retryable: true,
    };
  }

  if (status === 400 || status === 404 || status === 413) {
    return {
      kind: "bad_request",
      code: "AI_PROVIDER_ERROR",
      status,
      message: `${provider} API returned HTTP ${status}${detail ? `: ${detail}` : "."} Check the model or payload size, or copy the prompt pack instead.`,
      retryable: false,
    };
  }

  if (RETRYABLE_HTTP_STATUSES.has(status)) {
    return {
      kind: "busy",
      code: "AI_PROVIDER_ERROR",
      status,
      message: `${provider} API returned HTTP ${status}${detail ? `: ${detail}` : "."} Retry in a moment or try the lighter fallback model.`,
      retryable: true,
    };
  }

  return {
    kind: status >= 500 ? "busy" : "bad_request",
    code: "AI_PROVIDER_ERROR",
    status,
    message: `${provider} API returned HTTP ${status}${detail ? `: ${detail}` : "."} Retry in a moment or copy the prompt pack instead.`,
    retryable: status >= 500,
  };
};

interface ProviderRequestOptions {
  readonly provider: AiProvider;
  readonly apiKey: string;
  readonly systemPrompt: string;
  readonly userPrompt: string;
  readonly signal?: AbortSignal;
  readonly modelOverride?: string;
  readonly onAttempt?: (attempt: number, maxAttempts: number) => void;
  readonly sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
}

const buildProviderFetchInit = (
  provider: AiProvider,
  apiKey: string,
  modelId: string,
  systemPrompt: string,
  userPrompt: string,
  signal: AbortSignal,
): { readonly endpoint: string; readonly init: RequestInit } => {
  const endpoint = getProviderEndpoint(provider, modelId);

  if (provider === "openai") {
    return {
      endpoint,
      init: {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelId,
          response_format: { type: "json_object" },
          temperature: 0.2,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal,
      },
    };
  }

  if (provider === "anthropic") {
    return {
      endpoint,
      init: {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: modelId,
          max_tokens: 4096,
          temperature: 0.2,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
        signal,
      },
    };
  }

  return {
    endpoint,
    init: {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
      signal,
    },
  };
};

const requestJsonWithRetry = async ({
  provider,
  apiKey,
  systemPrompt,
  userPrompt,
  signal,
  modelOverride,
  onAttempt,
  sleep = defaultSleep,
}: ProviderRequestOptions): Promise<unknown> => {
  const modelId = getProviderModelName(provider, modelOverride);
  let networkRetriesUsed = 0;

  for (let attempt = 1; attempt <= MAX_RETRY_ATTEMPTS; attempt += 1) {
    if (signal?.aborted) {
      throw createLibError({
        code: "ABORTED",
        errorKind: "aborted",
        provider,
        model: modelId,
        message: "Note generation was cancelled.",
        retryable: false,
      });
    }

    onAttempt?.(attempt, MAX_RETRY_ATTEMPTS);

    const attemptController = new AbortController();
    let timedOut = false;
    const onOuterAbort = () => attemptController.abort();
    signal?.addEventListener("abort", onOuterAbort, { once: true });
    const timeoutId = setTimeout(() => {
      timedOut = true;
      attemptController.abort();
    }, AI_FETCH_TIMEOUT_MS);

    let response: Response;
    let parsedBody: unknown;
    let errorDetail: string | null = null;

    try {
      const { endpoint, init } = buildProviderFetchInit(
        provider,
        apiKey,
        modelId,
        systemPrompt,
        userPrompt,
        attemptController.signal,
      );
      response = await fetch(endpoint, init);
      // Keep the AbortController + 90s timeout active across BOTH fetch AND
      // reading the response body so stalled streams never hang indefinitely.
      if (response.ok) {
        parsedBody = await response.json();
      } else {
        errorDetail = await extractProviderErrorDetail(response, apiKey);
      }
    } catch (error) {
      if (timedOut || (error instanceof Error && error.name === "TimeoutError")) {
        throw createLibError({
          code: "AI_PROVIDER_ERROR",
          errorKind: "timeout",
          provider,
          model: modelId,
          message: `No response after 90 seconds from ${provider}.`,
          retryable: false,
        });
      }

      if (signal?.aborted || isAbortError(error)) {
        throw createLibError({
          code: "ABORTED",
          errorKind: "aborted",
          provider,
          model: modelId,
          message: "Note generation was cancelled.",
          retryable: false,
        });
      }

      // Network / CORS TypeError: retry once, then surface actionable error
      if (networkRetriesUsed < 1 && attempt < MAX_RETRY_ATTEMPTS) {
        networkRetriesUsed += 1;
        clearTimeout(timeoutId);
        signal?.removeEventListener("abort", onOuterAbort);
        await sleep(computeRetryDelayMs(attempt - 1), signal);
        continue;
      }

      const isOffline =
        typeof navigator !== "undefined" && navigator.onLine === false;

      throw createLibError({
        code: "NETWORK_ERROR",
        errorKind: "network",
        provider,
        model: modelId,
        message: isOffline
          ? "You appear to be offline. Reconnect to the internet and try generating notes again."
          : `Unable to reach the ${provider} API directly from your browser (network or CORS error). Check your connection, try another provider, or use "Copy prompt pack".`,
        retryable: true,
      });
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onOuterAbort);
    }

    if (response.ok) {
      return parsedBody;
    }

    const classified = classifyProviderHttpError(
      provider,
      response.status,
      errorDetail,
      response.headers,
    );

    const shouldRetry =
      classified.retryable &&
      attempt < MAX_RETRY_ATTEMPTS &&
      !(
        classified.kind === "rate_limit_temp" &&
        classified.retryAfterMs !== undefined &&
        classified.retryAfterMs > MAX_RETRY_AFTER_WAIT_MS
      );

    if (shouldRetry) {
      const waitMs =
        classified.retryAfterMs ?? computeRetryDelayMs(attempt - 1);
      try {
        await sleep(waitMs, signal);
      } catch {
        throw createLibError({
          code: "ABORTED",
          errorKind: "aborted",
          provider,
          model: modelId,
          message: "Note generation was cancelled.",
          retryable: false,
        });
      }
      continue;
    }

    throw createLibError({
      code: classified.code,
      errorKind: classified.kind,
      status: classified.status,
      retryAfterMs: classified.retryAfterMs,
      provider,
      model: modelId,
      message: classified.message,
      retryable: classified.retryable,
    });
  }

  throw createLibError({
    code: "AI_PROVIDER_ERROR",
    errorKind: "busy",
    provider,
    model: modelId,
    message: `${provider} did not respond after ${MAX_RETRY_ATTEMPTS} attempts.`,
    retryable: true,
  });
};

const requestProviderText = async (
  options: ProviderRequestOptions,
): Promise<string> => {
  const data = await requestJsonWithRetry(options);
  const { provider } = options;

  if (provider === "openai" && isRecord(data) && Array.isArray(data.choices)) {
    const first = data.choices[0];
    if (
      isRecord(first) &&
      isRecord(first.message) &&
      typeof first.message.content === "string"
    ) {
      return first.message.content;
    }
  }

  if (
    provider === "anthropic" &&
    isRecord(data) &&
    Array.isArray(data.content)
  ) {
    const textBlock = data.content.find(
      (block) =>
        isRecord(block) &&
        block.type === "text" &&
        typeof block.text === "string",
    );
    if (isRecord(textBlock) && typeof textBlock.text === "string") {
      return textBlock.text;
    }
  }

  if (
    provider === "gemini" &&
    isRecord(data) &&
    Array.isArray(data.candidates)
  ) {
    const first = data.candidates[0];
    if (
      isRecord(first) &&
      isRecord(first.content) &&
      Array.isArray(first.content.parts)
    ) {
      const part = first.content.parts[0];
      if (isRecord(part) && typeof part.text === "string") {
        return part.text;
      }
    }
  }

  throw createLibError({
    code: "INVALID_AI_RESPONSE",
    message: `${provider} returned an empty or unexpected response structure.`,
    retryable: true,
  });
};

export const generateInterviewNotes = async ({
  repo,
  provider,
  apiKey,
  signal,
  modelOverride,
  bypassCache = false,
  onAttempt,
  sleep,
}: GenerationRequest): Promise<GeneratedNotes> => {
  const trimmedKey = apiKey.trim();
  const resolvedModel = getProviderModelName(provider, modelOverride);
  if (!trimmedKey) {
    throw createLibError({
      code: "INVALID_API_KEY",
      errorKind: "auth",
      provider,
      model: resolvedModel,
      message: `Provide a valid ${provider} API key before generating notes.`,
      retryable: false,
    });
  }

  const systemPrompt = buildSynthesisSystemPrompt();
  const preparedPayload = buildTransformedRepoPayload(repo);
  const userPrompt = preparedPayload.promptText;

  const cacheKeyParams = {
    repoFullName: `${repo.owner}/${repo.name}`,
    commitSha: repo.commitSha,
    provider,
    model: resolvedModel,
    promptVersion: PROMPT_VERSION,
    sentPayload: userPrompt,
  };

  if (!bypassCache) {
    const cached = getCachedNotes(cacheKeyParams);
    if (cached) {
      return cached;
    }
  }

  const attemptParse = (rawText: string): GeneratedNotes => {
    const parsed = parseAndValidateNotesJson(
      rawText,
      repo,
      provider,
      modelOverride,
      preparedPayload.includedPaths,
    );
    return validateNotesEvidence(parsed, repo, preparedPayload.transformedByPath);
  };

  const repairOverviewWhy = async (
    notes: GeneratedNotes,
  ): Promise<GeneratedNotes> => {
    const overviewIdx = notes.sections.findIndex((s) => s.key === "overview");
    if (overviewIdx === -1) {
      return notes;
    }
    const overviewSection = notes.sections[overviewIdx];
    if (!isOverviewSectionWhyInvalid(overviewSection)) {
      return notes;
    }

    const [whatItem, howItem] = overviewSection.items;
    let repairedWhy: NoteItem | null = null;

    try {
      const repairPrompt = [
        `Repository: ${repo.owner}/${repo.name}`,
        `Overview summary: ${overviewSection.summary}`,
        whatItem ? `WHAT: ${whatItem.title} — ${whatItem.detail}` : "",
        howItem ? `HOW: ${howItem.title} — ${howItem.detail}` : "",
        'Generate ONLY the missing or duplicate WHY item as JSON: { "title": string, "detail": string, "tag": "found_in_code" | "inferred" }.',
        'It must explain why this design/decision is right or what problem it avoids in 1-2 sentences from an engineer\'s perspective. Do not start with "What" and do not repeat the summary.',
      ]
        .filter(Boolean)
        .join("\n");

      const raw = await requestProviderText({
        provider,
        apiKey: trimmedKey,
        systemPrompt,
        userPrompt: repairPrompt,
        signal,
        modelOverride,
        sleep,
      });
      const parsed: unknown = JSON.parse(stripCodeFences(raw));
      const candidate = parseNoteItem(parsed);
      if (
        candidate &&
        isOverviewWhyValid(candidate, overviewSection.summary, whatItem)
      ) {
        repairedWhy = candidate;
      }
    } catch {
      repairedWhy = null;
    }

    const nextItems = overviewSection.items.slice(0, 2);
    if (repairedWhy) {
      nextItems.push(repairedWhy);
    }

    const nextSections = notes.sections.map((section, idx) =>
      idx === overviewIdx ? { ...section, items: nextItems } : section,
    );
    return { ...notes, sections: nextSections };
  };

  const firstRaw = await requestProviderText({
    provider,
    apiKey: trimmedKey,
    systemPrompt,
    userPrompt,
    signal,
    modelOverride,
    onAttempt,
    sleep,
  });

  try {
    const finalNotes = await repairOverviewWhy(attemptParse(firstRaw));
    setCachedNotes(cacheKeyParams, finalNotes, repo.isPrivate);
    return finalNotes;
  } catch (firstError) {
    if (
      !(firstError instanceof PaliwanagLibError) ||
      firstError.code !== "INVALID_AI_RESPONSE"
    ) {
      throw firstError;
    }

    // Retry once with a stricter JSON reminder on malformed/incomplete JSON.
    const retryPrompt = `${userPrompt}\n\nIMPORTANT: Your previous response was not valid or complete JSON. Return ONLY a single valid JSON object with all 4 sections ("overview", "stack", "data_flow", "trade_offs") and "qas".`;
    const retryRaw = await requestProviderText({
      provider,
      apiKey: trimmedKey,
      systemPrompt,
      userPrompt: retryPrompt,
      signal,
      modelOverride,
      onAttempt,
      sleep,
    });

    try {
      const finalNotes = await repairOverviewWhy(attemptParse(retryRaw));
      setCachedNotes(cacheKeyParams, finalNotes, repo.isPrivate);
      return finalNotes;
    } catch (retryError) {
      const salvaged =
        trySalvagePartialNotes(
          retryRaw,
          repo,
          provider,
          modelOverride,
          preparedPayload.includedPaths,
        ) ??
        trySalvagePartialNotes(
          firstRaw,
          repo,
          provider,
          modelOverride,
          preparedPayload.includedPaths,
        );

      if (salvaged) {
        return validateNotesEvidence(
          salvaged,
          repo,
          preparedPayload.transformedByPath,
        );
      }

      throw retryError;
    }
  }
};
