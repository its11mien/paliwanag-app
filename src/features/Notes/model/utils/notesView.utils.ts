import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type {
  EvidenceBadgeMeta,
  OverviewPillar,
  StackEntry,
  TradeOffBreakdown,
} from "@/features/Notes/model/types/notesView.types";
import { isOverviewWhyValid } from "@/lib/ai/why.validator";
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
  const items = section?.items ?? [];
  const summary = section?.summary ?? "";
  const pillars: OverviewPillar[] = [];

  const whatItem = items[0];
  if (whatItem) {
    pillars.push({
      tag: "WHAT",
      title: whatItem.title,
      detail: whatItem.detail,
    });
  } else if (section) {
    pillars.push({
      tag: "WHAT",
      title: section.title,
      detail: summary || "Review the scanned repository files.",
    });
  }

  const howItem = items[1];
  if (howItem) {
    pillars.push({
      tag: "HOW",
      title: howItem.title,
      detail: howItem.detail,
    });
  }

  const whyItem = items[2];
  if (isOverviewWhyValid(whyItem, summary, whatItem) && whyItem) {
    pillars.push({
      tag: "WHY",
      title: whyItem.title,
      detail: whyItem.detail,
    });
  }

  return pillars;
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
  _sectionSummary?: string,
): TradeOffBreakdown => {
  void _sectionSummary;
  const sentences = item.detail
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const explicitCost =
    item.whatYouGiveUp?.trim() || item.alternativeConsidered?.trim() || "";

  if (explicitCost) {
    return {
      what: item.title,
      how: item.detail.trim(),
      why: explicitCost,
    };
  }

  return {
    what: item.title,
    how: sentences[0] ?? item.detail.trim(),
    why: sentences.slice(1).join(" "),
  };
};
