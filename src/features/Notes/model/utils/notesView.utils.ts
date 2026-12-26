import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type {
  EvidenceBadgeMeta,
  OverviewPillar,
  StackEntry,
  TradeOffBreakdown,
} from "@/features/Notes/model/types/notesView.types";
import type {
  ConfidenceTag,
  GeneratedNotes,
  NoteItem,
  NoteSection,
  StructuredNoteSectionKey,
} from "@/lib/types/notes.types";

export const getEvidenceBadgeMeta = (tag: ConfidenceTag): EvidenceBadgeMeta =>
  tag === "found_in_code"
    ? {
        label: NOTES_CONSTANTS.EVIDENCE_BADGES.FOUND_IN_CODE,
        tone: "success",
      }
    : {
        label: NOTES_CONSTANTS.EVIDENCE_BADGES.INFERRED,
        tone: "warning",
      };

export const findNoteSection = (
  notes: GeneratedNotes,
  key: StructuredNoteSectionKey,
): NoteSection | undefined =>
  notes.sections.find((section) => section.key === key);

export const buildOverviewPillars = (
  section: NoteSection | undefined,
): readonly OverviewPillar[] => {
  const tags: readonly ("WHAT" | "HOW" | "WHY")[] = ["WHAT", "HOW", "WHY"];
  const items = section?.items ?? [];

  return tags.map((tag, index) => {
    const item = items[index];
    if (item) {
      return {
        tag,
        title: item.title,
        detail: item.detail,
      };
    }

    return {
      tag,
      title: section?.title ?? "Repository Summary",
      detail: section?.summary ?? "Review the scanned repository files.",
    };
  });
};

const inferStackRole = (item: NoteItem): string => {
  const titleLower = item.title.toLowerCase();
  const combined = `${item.title} ${item.detail} ${item.fileRef ?? ""}`.toLowerCase();

  if (
    titleLower.includes("fastify") ||
    titleLower.includes("express") ||
    titleLower.includes("api") ||
    titleLower.includes("http")
  ) {
    return "API";
  }
  if (
    combined.includes("postgres") ||
    combined.includes("sql") ||
    /\bqueue\b/.test(combined) ||
    combined.includes("prisma") ||
    combined.includes("index") ||
    /\bdb\b/.test(combined)
  ) {
    return "storage and queue";
  }
  if (
    combined.includes("fastify") ||
    combined.includes("express") ||
    /\broutes?\b/.test(combined) ||
    combined.includes("http")
  ) {
    return "API";
  }
  if (
    combined.includes("zod") ||
    combined.includes("typescript") ||
    combined.includes("type") ||
    combined.includes("schema")
  ) {
    return "types";
  }
  if (
    combined.includes("next") ||
    combined.includes("react") ||
    combined.includes("tailwind") ||
    combined.includes("ui")
  ) {
    return "frontend";
  }
  if (
    combined.includes("vitest") ||
    combined.includes("jest") ||
    combined.includes("test")
  ) {
    return "testing";
  }
  return "runtime";
};

export const buildStackEntries = (
  section: NoteSection | undefined,
): readonly StackEntry[] =>
  (section?.items ?? []).map((item) => ({
    name: item.title,
    role: inferStackRole(item),
    detail: item.detail,
  }));

export const stripStepNumberPrefix = (title: string): string =>
  title.replace(/^\d+\.\s*/, "").trim();

export const buildTradeOffBreakdown = (
  item: NoteItem,
  sectionSummary: string,
): TradeOffBreakdown => {
  const sentences = item.detail
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  return {
    what: item.title,
    how: sentences[0] ?? item.detail,
    why: sentences.slice(1).join(" ") || sectionSummary || item.detail,
  };
};
