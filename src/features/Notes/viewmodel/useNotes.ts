"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  INITIAL_EXPANDED_SECTIONS,
  NOTES_CONSTANTS,
} from "@/features/Notes/model/constants/notesView.constants";
import type { NotesSectionId } from "@/features/Notes/model/types/notesView.types";
import type { SelectedEvidenceItem } from "@/features/Notes/view/components/EvidencePanel";
import { copyNotesForGoogleDocs } from "@/lib/export/googleDocs.export";
import type { GeneratedNotes } from "@/lib/types/notes.types";
import { getStorageItem, setStorageItem } from "@/shared/utils/storage.utils";

const ALL_SECTION_IDS: readonly NotesSectionId[] =
  NOTES_CONSTANTS.NAV_ENTRIES.map((entry) => entry.id);

const COPY_FEEDBACK_DURATION_MS = 2200;

interface PersistedPracticeState {
  mastered: number[];
  reviewAgain: number[];
}

const buildPracticeStorageKey = (notes: GeneratedNotes): string =>
  `paliwanag_practice_${notes.repoFullName}_${notes.commitSha ?? "head"}`;

const practiceListeners = new Set<() => void>();

const subscribePractice = (listener: () => void): (() => void) => {
  practiceListeners.add(listener);
  return () => {
    practiceListeners.delete(listener);
  };
};

const notifyPracticeListeners = (): void => {
  practiceListeners.forEach((listener) => listener());
};

const parsePersistedPractice = (
  raw: string,
): { mastered: Set<number>; reviewAgain: Set<number> } => {
  if (!raw) {
    return { mastered: new Set(), reviewAgain: new Set() };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedPracticeState>;
    const mastered = Array.isArray(parsed.mastered)
      ? parsed.mastered.filter((n): n is number => typeof n === "number")
      : [];
    const reviewAgain = Array.isArray(parsed.reviewAgain)
      ? parsed.reviewAgain.filter((n): n is number => typeof n === "number")
      : [];
    return {
      mastered: new Set(mastered),
      reviewAgain: new Set(reviewAgain),
    };
  } catch {
    return { mastered: new Set(), reviewAgain: new Set() };
  }
};

export interface UseNotesResult {
  expandedSections: Record<NotesSectionId, boolean>;
  allExpanded: boolean;
  activeSection: NotesSectionId;
  practiceMode: boolean;
  filterMissedOnly: boolean;
  revealedQAs: ReadonlySet<number>;
  masteredQAs: ReadonlySet<number>;
  reviewAgainQAs: ReadonlySet<number>;
  masteredCount: number;
  practicePercent: number;
  selectedEvidence: SelectedEvidenceItem | null;
  copiedGoogleDocs: boolean;
  isDownloadingDocx: boolean;
  exportError: string | null;
  toggleSection: (id: NotesSectionId) => void;
  toggleExpandAll: () => void;
  selectSection: (id: NotesSectionId) => void;
  togglePracticeMode: () => void;
  toggleFilterMissedOnly: () => void;
  toggleRevealQA: (index: number) => void;
  toggleMasteredQA: (index: number) => void;
  toggleReviewAgainQA: (index: number) => void;
  selectEvidence: (item: SelectedEvidenceItem | null) => void;
  handleCopyGoogleDocs: () => Promise<boolean>;
  handleDownloadDocx: () => Promise<boolean>;
}

export const useNotes = (notes: GeneratedNotes): UseNotesResult => {
  const practiceStorageKey = useMemo(
    () => buildPracticeStorageKey(notes),
    [notes],
  );

  const [expandedSections, setExpandedSections] = useState<
    Record<NotesSectionId, boolean>
  >(INITIAL_EXPANDED_SECTIONS);
  const [activeSection, setActiveSection] =
    useState<NotesSectionId>("overview");
  const [practiceMode, setPracticeMode] = useState(false);
  const [filterMissedOnly, setFilterMissedOnly] = useState(false);
  const [revealedQAs, setRevealedQAs] = useState<Set<number>>(() => new Set());
  const rawPracticeSnapshot = useSyncExternalStore(
    subscribePractice,
    () => getStorageItem(practiceStorageKey) ?? "",
    () => "",
  );
  const { mastered: masteredQAs, reviewAgain: reviewAgainQAs } = useMemo(
    () => parsePersistedPractice(rawPracticeSnapshot),
    [rawPracticeSnapshot],
  );
  const [selectedEvidence, setSelectedEvidence] =
    useState<SelectedEvidenceItem | null>(null);
  const [copiedGoogleDocs, setCopiedGoogleDocs] = useState(false);
  const [isDownloadingDocx, setIsDownloadingDocx] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );

  // Dynamic chapter scroll-spy for NotesSidebarNav
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return undefined;
    }

    const presentIds = ALL_SECTION_IDS.filter(
      (id) => document.getElementById(id) !== null,
    );
    if (presentIds.length === 0) {
      return undefined;
    }

    const handleScrollBounds = () => {
      if (window.scrollY <= 16) {
        setActiveSection(presentIds[0]);
        return;
      }
      const docHeight = document.documentElement.scrollHeight;
      if (window.innerHeight + window.scrollY >= docHeight - 24) {
        setActiveSection(presentIds[presentIds.length - 1]);
      }
    };

    window.addEventListener("scroll", handleScrollBounds, { passive: true });

    if (typeof IntersectionObserver === "undefined") {
      return () => {
        window.removeEventListener("scroll", handleScrollBounds);
      };
    }

    const visibleIds = new Set<NotesSectionId>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id as NotesSectionId;
          if (!presentIds.includes(id)) {
            continue;
          }
          if (entry.isIntersecting) {
            visibleIds.add(id);
          } else {
            visibleIds.delete(id);
          }
        }

        const firstVisible = presentIds.find((id) => visibleIds.has(id));
        if (firstVisible) {
          setActiveSection(firstVisible);
        }
      },
      {
        rootMargin: "-20% 0px -60% 0px",
        threshold: [0, 0.25, 0.5],
      },
    );

    presentIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        observer.observe(el);
      }
    });

    return () => {
      window.removeEventListener("scroll", handleScrollBounds);
      observer.disconnect();
    };
  }, [notes]);

  const persistPractice = useCallback(
    (nextMastered: Set<number>, nextReviewAgain: Set<number>) => {
      const payload: PersistedPracticeState = {
        mastered: Array.from(nextMastered),
        reviewAgain: Array.from(nextReviewAgain),
      };
      setStorageItem(practiceStorageKey, JSON.stringify(payload));
      notifyPracticeListeners();
    },
    [practiceStorageKey],
  );

  const allExpanded = useMemo(
    () => ALL_SECTION_IDS.every((id) => expandedSections[id]),
    [expandedSections],
  );

  const toggleSection = useCallback((id: NotesSectionId) => {
    setExpandedSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const toggleExpandAll = useCallback(() => {
    setExpandedSections((prev) => {
      const nextValue = !ALL_SECTION_IDS.every((id) => prev[id]);
      return {
        overview: nextValue,
        stack: nextValue,
        "data-flow": nextValue,
        "trade-offs": nextValue,
        "interview-qas": nextValue,
      };
    });
  }, []);

  const selectSection = useCallback((id: NotesSectionId) => {
    setActiveSection(id);
    setExpandedSections((prev) => ({ ...prev, [id]: true }));

    if (typeof document !== "undefined") {
      const target = document.getElementById(id);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const togglePracticeMode = useCallback(() => {
    setPracticeMode((prev) => {
      const next = !prev;
      if (next) {
        setRevealedQAs(new Set());
        setExpandedSections((sections) => ({
          ...sections,
          "interview-qas": true,
        }));
      } else {
        setFilterMissedOnly(false);
      }
      return next;
    });
  }, []);

  const toggleFilterMissedOnly = useCallback(() => {
    setFilterMissedOnly((prev) => !prev);
  }, []);

  const toggleRevealQA = useCallback((index: number) => {
    setRevealedQAs((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }, []);

  const toggleMasteredQA = useCallback(
    (index: number) => {
      const current = parsePersistedPractice(
        getStorageItem(practiceStorageKey) ?? "",
      );
      const nextMastered = new Set(current.mastered);
      const nextReview = new Set(current.reviewAgain);

      if (nextMastered.has(index)) {
        nextMastered.delete(index);
      } else {
        nextMastered.add(index);
        nextReview.delete(index);
      }

      persistPractice(nextMastered, nextReview);
    },
    [practiceStorageKey, persistPractice],
  );

  const toggleReviewAgainQA = useCallback(
    (index: number) => {
      const current = parsePersistedPractice(
        getStorageItem(practiceStorageKey) ?? "",
      );
      const nextReview = new Set(current.reviewAgain);
      const nextMastered = new Set(current.mastered);

      if (nextReview.has(index)) {
        nextReview.delete(index);
      } else {
        nextReview.add(index);
        nextMastered.delete(index);
      }

      persistPractice(nextMastered, nextReview);
    },
    [practiceStorageKey, persistPractice],
  );

  const selectEvidence = useCallback((item: SelectedEvidenceItem | null) => {
    setSelectedEvidence(item);
  }, []);

  const handleCopyGoogleDocs = useCallback(async (): Promise<boolean> => {
    setExportError(null);
    try {
      await copyNotesForGoogleDocs(notes);
      setCopiedGoogleDocs(true);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedGoogleDocs(false);
        copyTimerRef.current = null;
      }, COPY_FEEDBACK_DURATION_MS);
      return true;
    } catch (err) {
      setCopiedGoogleDocs(false);
      setExportError(
        err instanceof Error && err.message
          ? err.message
          : "Unable to copy formatted notes.",
      );
      return false;
    }
  }, [notes]);

  const handleDownloadDocx = useCallback(async (): Promise<boolean> => {
    setExportError(null);
    setIsDownloadingDocx(true);
    try {
      const { downloadNotesAsDocx } = await import("@/lib/export/docx.export");
      await downloadNotesAsDocx(notes);
      return true;
    } catch (err) {
      setExportError(
        err instanceof Error && err.message
          ? err.message
          : "Unable to download .docx file.",
      );
      return false;
    } finally {
      setIsDownloadingDocx(false);
    }
  }, [notes]);

  const totalQAs = notes.qas.length;
  const masteredCount = masteredQAs.size;
  const practicePercent =
    totalQAs > 0 ? Math.min(100, Math.round((masteredCount / totalQAs) * 100)) : 0;

  return {
    expandedSections,
    allExpanded,
    activeSection,
    practiceMode,
    filterMissedOnly,
    revealedQAs,
    masteredQAs,
    reviewAgainQAs,
    masteredCount,
    practicePercent,
    selectedEvidence,
    copiedGoogleDocs,
    isDownloadingDocx,
    exportError,
    toggleSection,
    toggleExpandAll,
    selectSection,
    togglePracticeMode,
    toggleFilterMissedOnly,
    toggleRevealQA,
    toggleMasteredQA,
    toggleReviewAgainQA,
    selectEvidence,
    handleCopyGoogleDocs,
    handleDownloadDocx,
  };
};
