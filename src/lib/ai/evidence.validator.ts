import { OMISSION_MARKER } from "@/lib/github/transform.github";
import type {
  DataFlowEdgeItem,
  DataFlowNodeItem,
  EvidenceRef,
  GeneratedNotes,
  InterviewQA,
  NoteItem,
} from "@/lib/types/notes.types";
import type { RepoFile, ScannedRepo } from "@/lib/types/repo.types";

const normalizeWhitespace = (value: string): string =>
  value.replace(/\s+/g, " ").trim();

const normalizePath = (value: string): string =>
  value.trim().replace(/^\/+/, "");

const splitNormalizedSegments = (value: string): readonly string[] =>
  value
    .split(OMISSION_MARKER)
    .map((segment) => normalizeWhitespace(segment))
    .filter((segment) => segment.length > 0);

interface IndexedFileEntry {
  readonly file: RepoFile;
  readonly originalSegments: readonly string[];
  readonly transformedSegments: readonly string[];
}

const buildFileIndex = (
  files: readonly RepoFile[],
  transformedByPath?: ReadonlyMap<string, string>,
): Map<string, IndexedFileEntry> => {
  const index = new Map<string, IndexedFileEntry>();
  for (const file of files) {
    const key = normalizePath(file.path);
    const transformedText =
      transformedByPath?.get(file.path) ?? transformedByPath?.get(key);
    index.set(key, {
      file,
      originalSegments: splitNormalizedSegments(file.content ?? ""),
      transformedSegments: transformedText
        ? splitNormalizedSegments(transformedText)
        : [],
    });
  }
  return index;
};

const matchesAnySingleSegment = (
  entry: IndexedFileEntry,
  normalizedSnippet: string,
): boolean => {
  if (
    !normalizedSnippet ||
    normalizedSnippet.includes(OMISSION_MARKER)
  ) {
    return false;
  }

  for (const segment of entry.originalSegments) {
    if (segment.includes(normalizedSnippet)) {
      return true;
    }
  }

  for (const segment of entry.transformedSegments) {
    if (segment.includes(normalizedSnippet)) {
      return true;
    }
  }

  return false;
};

const verifyEvidence = (
  fileRef: string | undefined,
  evidence: EvidenceRef | undefined,
  snippetFallback: string | undefined,
  fileIndex: Map<string, IndexedFileEntry>,
): { readonly verified: boolean; readonly cleanFileRef?: string; readonly cleanEvidence?: EvidenceRef } => {
  const candidatePath = normalizePath(evidence?.fileRef ?? fileRef ?? "");
  if (!candidatePath) {
    return { verified: false };
  }

  const entry = fileIndex.get(candidatePath);
  if (!entry) {
    return { verified: false };
  }

  const snippet = evidence?.snippet ?? snippetFallback;
  if (snippet && snippet.trim().length > 0) {
    const normalizedSnippet = normalizeWhitespace(snippet);
    if (!matchesAnySingleSegment(entry, normalizedSnippet)) {
      return { verified: false, cleanFileRef: candidatePath };
    }
  }

  return {
    verified: true,
    cleanFileRef: candidatePath,
    ...(evidence
      ? {
          cleanEvidence: {
            ...evidence,
            fileRef: candidatePath,
          },
        }
      : {}),
  };
};

const validateNoteItem = (
  item: NoteItem,
  fileIndex: Map<string, IndexedFileEntry>,
): NoteItem => {
  const check = verifyEvidence(item.fileRef, item.evidence, undefined, fileIndex);

  if (item.tag === "found_in_code") {
    if (!check.verified) {
      const rest: NoteItem = {
        title: item.title,
        detail: item.detail,
        tag: "inferred",
        ...(check.cleanFileRef ? { fileRef: check.cleanFileRef } : {}),
        ...(item.alternativeConsidered
          ? { alternativeConsidered: item.alternativeConsidered }
          : {}),
        ...(item.whatWouldChangeNext
          ? { whatWouldChangeNext: item.whatWouldChangeNext }
          : {}),
      };
      return rest;
    }

    return {
      ...item,
      ...(check.cleanFileRef ? { fileRef: check.cleanFileRef } : {}),
      ...(check.cleanEvidence ? { evidence: check.cleanEvidence } : {}),
    };
  }

  return {
    ...item,
    ...(check.cleanFileRef ? { fileRef: check.cleanFileRef } : { fileRef: undefined }),
    ...(check.verified && check.cleanEvidence
      ? { evidence: check.cleanEvidence }
      : { evidence: undefined }),
  };
};

const validateDataFlowNode = (
  node: DataFlowNodeItem,
  fileIndex: Map<string, IndexedFileEntry>,
): DataFlowNodeItem => {
  if (node.tag !== "found_in_code") {
    return node;
  }

  const check = verifyEvidence(
    node.fileRef,
    undefined,
    node.codeSnippet,
    fileIndex,
  );
  if (!check.verified) {
    return {
      ...node,
      tag: "inferred",
      ...(check.cleanFileRef ? { fileRef: check.cleanFileRef } : { fileRef: undefined }),
    };
  }

  return {
    ...node,
    ...(check.cleanFileRef ? { fileRef: check.cleanFileRef } : {}),
  };
};

const validateInterviewQA = (
  qa: InterviewQA,
  fileIndex: Map<string, IndexedFileEntry>,
): InterviewQA => {
  const check = verifyEvidence(qa.fileRef, qa.evidence, undefined, fileIndex);

  if (qa.tag === "found_in_code") {
    if (!check.verified) {
      return {
        id: qa.id,
        question: qa.question,
        answer: qa.answer,
        tag: "inferred",
        ...(qa.shortAnswer30s ? { shortAnswer30s: qa.shortAnswer30s } : {}),
        ...(qa.followUp ? { followUp: qa.followUp } : {}),
        ...(qa.difficulty ? { difficulty: qa.difficulty } : {}),
        ...(check.cleanFileRef ? { fileRef: check.cleanFileRef } : {}),
      };
    }

    return {
      ...qa,
      ...(check.cleanFileRef ? { fileRef: check.cleanFileRef } : {}),
      ...(check.cleanEvidence ? { evidence: check.cleanEvidence } : {}),
    };
  }

  return {
    ...qa,
    ...(check.cleanFileRef ? { fileRef: check.cleanFileRef } : { fileRef: undefined }),
    ...(check.verified && check.cleanEvidence
      ? { evidence: check.cleanEvidence }
      : { evidence: undefined }),
  };
};

const validateDataFlowEdge = (
  edge: DataFlowEdgeItem,
  nodeById: ReadonlyMap<string, DataFlowNodeItem>,
  fileIndex: Map<string, IndexedFileEntry>,
): DataFlowEdgeItem => {
  const quote = edge.quote?.trim();
  if (!quote) {
    // Only mark compact-schema edges (those with edgeType) as unverified when missing a quote
    return edge.edgeType ? { ...edge, verified: false } : edge;
  }

  const normalizedQuote = normalizeWhitespace(quote);
  const sourceNode = nodeById.get(edge.source);
  const targetNode = nodeById.get(edge.target);

  const candidatePaths: string[] = [];
  if (sourceNode?.fileRef) {
    candidatePaths.push(normalizePath(sourceNode.fileRef));
  }
  if (targetNode?.fileRef) {
    candidatePaths.push(normalizePath(targetNode.fileRef));
  }

  // Check source/target files first
  for (const candidatePath of candidatePaths) {
    const entry = fileIndex.get(candidatePath);
    if (entry && matchesAnySingleSegment(entry, normalizedQuote)) {
      return { ...edge, verified: true };
    }
  }

  // If neither endpoint had a fileRef (e.g. actor -> external), check all fetched files
  if (candidatePaths.length === 0) {
    for (const entry of fileIndex.values()) {
      if (matchesAnySingleSegment(entry, normalizedQuote)) {
        return { ...edge, verified: true };
      }
    }
  }

  return { ...edge, verified: false };
};

/**
 * Post-processes generated notes against the actually fetched repository files.
 * Accepts a quote if it matches a single non-omitted whitespace-normalized segment
 * of either the original file content OR the transformed text sent to the AI.
 * Never allows quotes to match across an `[... omitted ...]` boundary or across files.
 */
export const validateNotesEvidence = (
  notes: GeneratedNotes,
  repo: ScannedRepo,
  transformedByPath?: ReadonlyMap<string, string>,
): GeneratedNotes => {
  const fileIndex = buildFileIndex(repo.highSignalFiles, transformedByPath);

  const sections = notes.sections.map((section) => {
    if (!section.dataFlow) {
      return {
        ...section,
        items: section.items.map((item) => validateNoteItem(item, fileIndex)),
      };
    }

    const validatedNodes = section.dataFlow.nodes.map((node) =>
      validateDataFlowNode(node, fileIndex),
    );
    const nodeById = new Map(validatedNodes.map((n) => [n.id, n]));
    const validatedEdges = section.dataFlow.edges.map((edge) =>
      validateDataFlowEdge(edge, nodeById, fileIndex),
    );

    return {
      ...section,
      items: section.items.map((item) => validateNoteItem(item, fileIndex)),
      dataFlow: {
        ...section.dataFlow,
        nodes: validatedNodes,
        edges: validatedEdges,
      },
    };
  });

  const qas = notes.qas.map((qa) => validateInterviewQA(qa, fileIndex));

  return {
    ...notes,
    sections,
    qas,
  };
};
