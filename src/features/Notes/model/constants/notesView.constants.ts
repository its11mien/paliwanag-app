import type {
  NotesNavEntry,
  NotesSectionId,
} from "@/features/Notes/model/types/notesView.types";

const NAV_ENTRIES: readonly NotesNavEntry[] = [
  { id: "overview", label: "Overview", icon: "overview" },
  { id: "stack", label: "Stack", icon: "stack" },
  { id: "data-flow", label: "Data Flow", icon: "data-flow" },
  { id: "trade-offs", label: "Trade-Offs", icon: "trade-offs" },
  {
    id: "interview-qas",
    label: "Top 10 Interview Q&As",
    icon: "interview-qas",
  },
] as const;

export const INITIAL_EXPANDED_SECTIONS: Record<NotesSectionId, boolean> = {
  overview: true,
  stack: true,
  "data-flow": true,
  "trade-offs": true,
  "interview-qas": true,
};

export const NOTES_CONSTANTS = {
  NAV_ARIA_LABEL: "Notes sections",
  NAV_ENTRIES,
  HEADER: {
    SAMPLE_BADGE: "Sample",
    BASED_ON_PREFIX: "Based on",
    FILES_UNIT: "files",
    FILE_UNIT: "file",
    TITLE: "Interview cheat sheet",
    EXPAND_ALL_LABEL: "Expand all",
    COLLAPSE_ALL_LABEL: "Collapse all",
    PRACTICE_MODE_LABEL: "Practice mode",
    COPY_GDOCS_LABEL: "Copy for Google Docs",
    COPIED_GDOCS_LABEL: "Copied!",
    DOWNLOAD_DOCX_LABEL: "Download .docx",
    DOWNLOADING_DOCX_LABEL: "Preparing .docx...",
    DISCLAIMER: "AI can be wrong. Verify before your interview.",
  },
  EVIDENCE_BADGES: {
    FOUND_IN_CODE: "Found in code",
    INFERRED: "Inferred - check this",
  },
  TRADE_OFFS_LABELS: {
    WHAT: "What",
    HOW: "How",
    WHY: "Why",
  },
  QA: {
    PRACTICE_PROGRESS_LABEL: "Practice progress",
    GOT_IT_SUFFIX: "Got it",
    REVEAL_LABEL: "Tap to reveal",
    HIDE_LABEL: "Hide answer",
    MARK_MASTERED_LABEL: "Got it",
    MASTERED_LABEL: "Got it ✓",
    PROGRESS_ARIA_LABEL: "Interview Q&A practice progress",
  },
} as const;
