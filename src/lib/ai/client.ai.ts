import { createLibError, PaliwanagLibError } from "@/lib/types/byok.types";
import type { AiProvider, GenerationRequest } from "@/lib/types/byok.types";
import type {
  ConfidenceTag,
  DataFlowEdgeItem,
  DataFlowGraph,
  DataFlowNodeItem,
  DataFlowNodeKind,
  GeneratedNotes,
  InterviewQA,
  NoteItem,
  NoteSection,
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

const OPENAI_ENDPOINT = "https://api.openai.com/v1/chat/completions";
const OPENAI_MODEL = "gpt-4o-mini";

const ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_MODEL = "claude-3-5-sonnet-latest";

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

export const buildSynthesisSystemPrompt = (): string =>
  [
    "You are Paliwanag, an expert technical interview coach.",
    "Analyze ONLY the repository files supplied in the user prompt and produce concise, accurate What / How / Why interview talking points.",
    "Strict rules:",
    '1. Every claim and Q&A MUST carry a "tag" of either "found_in_code" (directly supported by a supplied file; include exact "fileRef") or "inferred" (reasonable engineering deduction not explicitly proven in the files).',
    "2. Never fabricate files, metrics, or behavior that contradict the code.",
    "3. Return ONLY valid JSON (no markdown commentary) with this exact shape:",
    '{ "sections": [ { "key": "overview" | "stack" | "data_flow" | "trade_offs", "title": string, "summary": string, "items": [ { "title": string, "detail": string, "fileRef"?: string, "tag": "found_in_code" | "inferred" } ], "dataFlow"?: { "nodes": [ { "id": string, "title": string, "subtitle"?: string, "kind"?: "client" | "api" | "database" | "worker" | "queue" | "retry" | "service", "summary": string, "explanation": string, "codeSnippet"?: string, "codeLanguage"?: string, "interviewTakeaway": string, "fileRef"?: string, "tag"?: "found_in_code" | "inferred" } ], "edges": [ { "id": string, "source": string, "target": string, "label"?: string } ] } } ], "qas": [ { "id": string, "question": string, "answer": string, "fileRef"?: string, "tag": "found_in_code" | "inferred" } ] }',
    '4. Include all 4 sections ("overview", "stack", "data_flow", "trade_offs") and exactly 10 high-signal interview Q&As in "qas". For "data_flow", also include a concise "dataFlow" graph of 3-5 nodes and labeled directional edges.',
  ].join("\n");

export const buildRepoContextPrompt = (repo: ScannedRepo): string => {
  const fileBlocks = repo.highSignalFiles.map((file) => {
    const body = file.content?.trim()
      ? file.content
      : "[Content omitted or empty]";
    return `--- FILE: ${file.path} (${file.signalReason}) ---\n${body}`;
  });

  return [
    `Repository: ${repo.owner}/${repo.name} (${repo.url})`,
    `Default branch: ${repo.defaultBranch}`,
    `High-signal files queued: ${repo.highSignalFiles.length} of ${repo.totalFilesScanned} total files`,
    `Token budget used: ${repo.queuedTokens} / ${repo.tokenBudgetCap}${repo.isTruncated ? " (truncated)" : ""}`,
    "",
    ...fileBlocks,
  ].join("\n");
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isConfidenceTag = (value: unknown): value is ConfidenceTag =>
  value === "found_in_code" || value === "inferred";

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
];

const isDataFlowNodeKind = (value: unknown): value is DataFlowNodeKind =>
  typeof value === "string" &&
  VALID_NODE_KINDS.includes(value as DataFlowNodeKind);

const parseDataFlowNode = (raw: unknown): DataFlowNodeItem | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const summary = typeof raw.summary === "string" ? raw.summary.trim() : "";
  const explanation =
    typeof raw.explanation === "string" ? raw.explanation.trim() : summary;
  const interviewTakeaway =
    typeof raw.interviewTakeaway === "string"
      ? raw.interviewTakeaway.trim()
      : "";

  if (!id || !title || !summary) {
    return null;
  }

  const subtitle =
    typeof raw.subtitle === "string" && raw.subtitle.trim().length > 0
      ? raw.subtitle.trim()
      : undefined;
  const kind = isDataFlowNodeKind(raw.kind) ? raw.kind : undefined;
  const codeSnippet =
    typeof raw.codeSnippet === "string" && raw.codeSnippet.trim().length > 0
      ? raw.codeSnippet.trim()
      : undefined;
  const codeLanguage =
    typeof raw.codeLanguage === "string" && raw.codeLanguage.trim().length > 0
      ? raw.codeLanguage.trim()
      : undefined;
  const fileRef =
    typeof raw.fileRef === "string" && raw.fileRef.trim().length > 0
      ? raw.fileRef.trim()
      : undefined;
  const tag = isConfidenceTag(raw.tag) ? raw.tag : undefined;

  return {
    id,
    title,
    ...(subtitle ? { subtitle } : {}),
    ...(kind ? { kind } : {}),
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

  const source = typeof raw.source === "string" ? raw.source.trim() : "";
  const target = typeof raw.target === "string" ? raw.target.trim() : "";
  if (!source || !target || !nodeIds.has(source) || !nodeIds.has(target)) {
    return null;
  }

  const id =
    typeof raw.id === "string" && raw.id.trim().length > 0
      ? raw.id.trim()
      : `edge-${index + 1}`;
  const label =
    typeof raw.label === "string" && raw.label.trim().length > 0
      ? raw.label.trim()
      : undefined;

  return label ? { id, source, target, label } : { id, source, target };
};

const parseDataFlowGraph = (raw: unknown): DataFlowGraph | undefined => {
  if (!isRecord(raw) || !Array.isArray(raw.nodes)) {
    return undefined;
  }

  const nodes = raw.nodes
    .map(parseDataFlowNode)
    .filter((node): node is DataFlowNodeItem => node !== null);

  if (nodes.length === 0) {
    return undefined;
  }

  const nodeIds = new Set(nodes.map((node) => node.id));
  const edges = Array.isArray(raw.edges)
    ? raw.edges
        .map((edge, index) => parseDataFlowEdge(edge, nodeIds, index))
        .filter((edge): edge is DataFlowEdgeItem => edge !== null)
    : [];

  return { nodes, edges };
};

const parseNoteItem = (raw: unknown): NoteItem | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const detail = typeof raw.detail === "string" ? raw.detail.trim() : "";
  const fileRef =
    typeof raw.fileRef === "string" && raw.fileRef.trim().length > 0
      ? raw.fileRef.trim()
      : undefined;
  const tag: ConfidenceTag = isConfidenceTag(raw.tag) ? raw.tag : "inferred";

  if (!title || !detail) {
    return null;
  }

  return fileRef ? { title, detail, fileRef, tag } : { title, detail, tag };
};

const parseInterviewQA = (raw: unknown, index: number): InterviewQA | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const question = typeof raw.question === "string" ? raw.question.trim() : "";
  const answer = typeof raw.answer === "string" ? raw.answer.trim() : "";
  const id =
    typeof raw.id === "string" && raw.id.trim().length > 0
      ? raw.id.trim()
      : `qa-${index + 1}`;
  const fileRef =
    typeof raw.fileRef === "string" && raw.fileRef.trim().length > 0
      ? raw.fileRef.trim()
      : undefined;
  const tag: ConfidenceTag = isConfidenceTag(raw.tag) ? raw.tag : "inferred";

  if (!question || !answer) {
    return null;
  }

  return fileRef
    ? { id, question, answer, fileRef, tag }
    : { id, question, answer, tag };
};

export const parseAndValidateNotesJson = (
  rawText: string,
  repo: ScannedRepo,
  provider: AiProvider,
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

  if (!isRecord(parsed) || !Array.isArray(parsed.sections) || !Array.isArray(parsed.qas)) {
    throw createLibError({
      code: "INVALID_AI_RESPONSE",
      message: "The AI response was missing required sections or Q&As.",
      retryable: true,
    });
  }

  const sectionMap = new Map<StructuredNoteSectionKey, NoteSection>();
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
      typeof rawSection.title === "string" && rawSection.title.trim().length > 0
        ? rawSection.title.trim()
        : DEFAULT_SECTION_TITLES[typedKey];
    const summary =
      typeof rawSection.summary === "string" ? rawSection.summary.trim() : "";
    const items = Array.isArray(rawSection.items)
      ? rawSection.items
          .map(parseNoteItem)
          .filter((item): item is NoteItem => item !== null)
      : [];

    if (items.length > 0) {
      const dataFlow =
        typedKey === "data_flow"
          ? parseDataFlowGraph(rawSection.dataFlow)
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

  const sections = REQUIRED_SECTION_KEYS.map((key) => sectionMap.get(key)).filter(
    (section): section is NoteSection => section !== undefined,
  );

  if (sections.length !== REQUIRED_SECTION_KEYS.length) {
    throw createLibError({
      code: "INVALID_AI_RESPONSE",
      message:
        "The AI response did not include all four required note sections.",
      retryable: true,
    });
  }

  const qas = parsed.qas
    .map((qa, index) => parseInterviewQA(qa, index))
    .filter((qa): qa is InterviewQA => qa !== null)
    .slice(0, 10);

  if (qas.length === 0) {
    throw createLibError({
      code: "INVALID_AI_RESPONSE",
      message: "The AI response did not include valid interview Q&As.",
      retryable: true,
    });
  }

  return {
    repoFullName: `${repo.owner}/${repo.name}`,
    generatedAt: new Date().toISOString(),
    provider,
    source: repo.source,
    sections,
    qas,
  };
};

const isAbortError = (error: unknown): boolean =>
  error instanceof Error && error.name === "AbortError";

const mapProviderHttpError = (
  provider: AiProvider,
  status: number,
): PaliwanagLibError => {
  if (status === 401 || status === 403) {
    return createLibError({
      code: "INVALID_API_KEY",
      message: `Your ${provider} API key was rejected. Check the key and try again.`,
      retryable: false,
    });
  }

  if (status === 429) {
    return createLibError({
      code: "RATE_LIMITED",
      message: `Rate limit reached on ${provider}. Wait a moment and retry.`,
      retryable: true,
    });
  }

  return createLibError({
    code: "AI_PROVIDER_ERROR",
    message: `${provider} API returned HTTP ${status}.`,
    retryable: status >= 500,
  });
};

const requestProviderText = async (
  provider: AiProvider,
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  signal?: AbortSignal,
): Promise<string> => {
  let response: Response;

  try {
    if (provider === "openai") {
      response = await fetch(OPENAI_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          response_format: { type: "json_object" },
          temperature: 0.2,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal,
      });
    } else if (provider === "anthropic") {
      response = await fetch(ANTHROPIC_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: ANTHROPIC_MODEL,
          max_tokens: 4096,
          temperature: 0.2,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
        signal,
      });
    } else {
      response = await fetch(GEMINI_ENDPOINT, {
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
      });
    }
  } catch (error) {
    if (isAbortError(error)) {
      throw createLibError({
        code: "ABORTED",
        message: "Note generation was cancelled.",
        retryable: true,
      });
    }

    throw createLibError({
      code: "NETWORK_ERROR",
      message: `Unable to reach the ${provider} API. Check your connection.`,
      retryable: true,
    });
  }

  if (!response.ok) {
    throw mapProviderHttpError(provider, response.status);
  }

  const data: unknown = await response.json();

  if (provider === "openai" && isRecord(data) && Array.isArray(data.choices)) {
    const first = data.choices[0];
    if (isRecord(first) && isRecord(first.message) && typeof first.message.content === "string") {
      return first.message.content;
    }
  }

  if (provider === "anthropic" && isRecord(data) && Array.isArray(data.content)) {
    const textBlock = data.content.find(
      (block) => isRecord(block) && block.type === "text" && typeof block.text === "string",
    );
    if (isRecord(textBlock) && typeof textBlock.text === "string") {
      return textBlock.text;
    }
  }

  if (provider === "gemini" && isRecord(data) && Array.isArray(data.candidates)) {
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
}: GenerationRequest): Promise<GeneratedNotes> => {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw createLibError({
      code: "INVALID_API_KEY",
      message: `Provide a valid ${provider} API key before generating notes.`,
      retryable: false,
    });
  }

  const systemPrompt = buildSynthesisSystemPrompt();
  const userPrompt = buildRepoContextPrompt(repo);

  const rawText = await requestProviderText(
    provider,
    trimmedKey,
    systemPrompt,
    userPrompt,
    signal,
  );

  return parseAndValidateNotesJson(rawText, repo, provider);
};
