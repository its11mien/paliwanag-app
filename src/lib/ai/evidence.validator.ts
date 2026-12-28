import type {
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

const buildFileIndex = (
  files: readonly RepoFile[],
): Map<string, { readonly file: RepoFile; readonly normalizedContent: string }> => {
  const index = new Map<
    string,
    { readonly file: RepoFile; readonly normalizedContent: string }
  >();
  for (const file of files) {
    const key = normalizePath(file.path);
    index.set(key, {
      file,
      normalizedContent: normalizeWhitespace(file.content ?? ""),
    });
  }
  return index;
};

const verifyEvidence = (
  fileRef: string | undefined,
  evidence: EvidenceRef | undefined,
  snippetFallback: string | undefined,
  fileIndex: Map<
    string,
    { readonly file: RepoFile; readonly normalizedContent: string }
  >,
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
    if (
      !entry.normalizedContent ||
      !entry.normalizedContent.includes(normalizedSnippet)
    ) {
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
  fileIndex: Map<
    string,
    { readonly file: RepoFile; readonly normalizedContent: string }
  >,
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
  fileIndex: Map<
    string,
    { readonly file: RepoFile; readonly normalizedContent: string }
  >,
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
  fileIndex: Map<
    string,
    { readonly file: RepoFile; readonly normalizedContent: string }
  >,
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

/**
 * Post-processes generated notes against the actually fetched repository files.
 * Any "found_in_code" claim whose fileRef is not in repo.highSignalFiles or
 * whose quoted snippet does not appear in that file (whitespace-normalized)
 * is downgraded to "inferred" and its unverified evidence is dropped.
 */
export const validateNotesEvidence = (
  notes: GeneratedNotes,
  repo: ScannedRepo,
): GeneratedNotes => {
  const fileIndex = buildFileIndex(repo.highSignalFiles);

  const sections = notes.sections.map((section) => ({
    ...section,
    items: section.items.map((item) => validateNoteItem(item, fileIndex)),
    ...(section.dataFlow
      ? {
          dataFlow: {
            ...section.dataFlow,
            nodes: section.dataFlow.nodes.map((node) =>
              validateDataFlowNode(node, fileIndex),
            ),
          },
        }
      : {}),
  }));

  const qas = notes.qas.map((qa) => validateInterviewQA(qa, fileIndex));

  return {
    ...notes,
    sections,
    qas,
  };
};
