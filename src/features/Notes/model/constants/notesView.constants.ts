import type { IconType } from "react-icons";
import {
  FiAlertTriangle,
  FiBookOpen,
  FiCheck,
  FiChevronDown,
  FiChevronUp,
  FiChevronsDown,
  FiChevronsUp,
  FiCode,
  FiCompass,
  FiCopy,
  FiDownload,
  FiExternalLink,
  FiGitBranch,
  FiGithub,
  FiHelpCircle,
  FiLayers,
  FiSliders,
  FiX,
} from "react-icons/fi";
import { LuGraduationCap } from "react-icons/lu";
import type {
  NotesNavEntry,
  NotesSectionIconKey,
  NotesSectionId,
} from "@/features/Notes/model/types/notesView.types";

const SECTION_ICONS: Record<NotesSectionIconKey, IconType> = {
  overview: FiBookOpen,
  stack: FiLayers,
  "data-flow": FiGitBranch,
  "trade-offs": FiSliders,
  "interview-qas": FiHelpCircle,
};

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
    START_TOUR_LABEL: "Take the tour",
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
  DATA_FLOW: {
    HINT_TEXT: "Hover a node to trace · Click for technical breakdown",
    RESET_VIEW_LABEL: "Reset view",
    TAKEAWAY_HEADING: "Why this matters",
    CODE_SNIPPET_HEADING: "Code snippet",
    CLOSE_DETAIL_LABEL: "Close node details",
  },
  LOADING_OVERLAY: {
    TITLE: "Generating interview notes...",
    SUBTITLE: "Usually takes a few seconds",
    STEPS: [
      "Filtering high-signal files...",
      "Sending context to AI provider...",
      "Building Data Flow diagram...",
    ] as readonly string[],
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
  SECTION_ICONS,
  ICONS: {
    ALERT: FiAlertTriangle,
    CHECK: FiCheck,
    CHEVRON_DOWN: FiChevronDown,
    CHEVRON_UP: FiChevronUp,
    CHEVRONS_DOWN: FiChevronsDown,
    CHEVRONS_UP: FiChevronsUp,
    CODE: FiCode,
    COMPASS: FiCompass,
    COPY: FiCopy,
    DOWNLOAD: FiDownload,
    EXTERNAL_LINK: FiExternalLink,
    GITHUB: FiGithub,
    PRACTICE: LuGraduationCap,
    CLOSE: FiX,
  },
} as const;
