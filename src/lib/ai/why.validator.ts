import type { NoteItem, NoteSection } from "@/lib/types/notes.types";

const DUPLICATE_OVERLAP_THRESHOLD = 0.85;

const tokenizeNormalized = (text: string): Set<string> => {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1);
  return new Set(cleaned);
};

export const computeNormalizedTokenOverlap = (a: string, b: string): number => {
  const tokensA = tokenizeNormalized(a);
  const tokensB = tokenizeNormalized(b);
  if (tokensA.size === 0 || tokensB.size === 0) {
    return 0;
  }

  let shared = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) {
      shared += 1;
    }
  }

  return shared / Math.min(tokensA.size, tokensB.size);
};

export const isOverviewWhyValid = (
  whyItem: NoteItem | undefined,
  overviewSummary: string,
  whatItem: NoteItem | undefined,
): boolean => {
  if (!whyItem) {
    return false;
  }

  const title = whyItem.title.trim();
  const detail = whyItem.detail.trim();

  if (!title || !detail) {
    return false;
  }

  if (/^what\b/i.test(title) || /^what\b/i.test(detail)) {
    return false;
  }

  const combinedWhy = `${title} ${detail}`;
  if (
    overviewSummary.trim() &&
    computeNormalizedTokenOverlap(combinedWhy, overviewSummary) >
      DUPLICATE_OVERLAP_THRESHOLD
  ) {
    return false;
  }

  if (whatItem) {
    const combinedWhat = `${whatItem.title} ${whatItem.detail}`;
    if (
      computeNormalizedTokenOverlap(combinedWhy, combinedWhat) >
      DUPLICATE_OVERLAP_THRESHOLD
    ) {
      return false;
    }
  }

  return true;
};

export const isOverviewSectionWhyInvalid = (
  overviewSection: NoteSection | undefined,
): boolean => {
  if (!overviewSection) {
    return false;
  }
  const [whatItem, , whyItem] = overviewSection.items;
  return !isOverviewWhyValid(whyItem, overviewSection.summary, whatItem);
};
