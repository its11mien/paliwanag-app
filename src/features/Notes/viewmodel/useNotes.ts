"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  INITIAL_EXPANDED_SECTIONS,
  NOTES_CONSTANTS,
} from "@/features/Notes/model/constants/notesView.constants";
import type { NotesSectionId } from "@/features/Notes/model/types/notesView.types";
import { downloadNotesAsDocx } from "@/lib/export/docx.export";
import { copyNotesForGoogleDocs } from "@/lib/export/googleDocs.export";
import type { GeneratedNotes } from "@/lib/types/notes.types";

const ALL_SECTION_IDS: readonly NotesSectionId[] =
  NOTES_CONSTANTS.NAV_ENTRIES.map((entry) => entry.id);

const COPY_FEEDBACK_DURATION_MS = 2200;

export interface UseNotesResult {
  expandedSections: Record<NotesSectionId, boolean>;
  allExpanded: boolean;
  activeSection: NotesSectionId;
  practiceMode: boolean;
  revealedQAs: ReadonlySet<number>;
  masteredQAs: ReadonlySet<number>;
  masteredCount: number;
  practicePercent: number;
  copiedGoogleDocs: boolean;
  isDownloadingDocx: boolean;
  exportError: string | null;
  toggleSection: (id: NotesSectionId) => void;
  toggleExpandAll: () => void;
  selectSection: (id: NotesSectionId) => void;
  togglePracticeMode: () => void;
  toggleRevealQA: (index: number) => void;
  toggleMasteredQA: (index: number) => void;
  handleCopyGoogleDocs: () => Promise<boolean>;
  handleDownloadDocx: () => Promise<boolean>;
}

export const useNotes = (notes: GeneratedNotes): UseNotesResult => {
  const [expandedSections, setExpandedSections] = useState<
    Record<NotesSectionId, boolean>
  >(INITIAL_EXPANDED_SECTIONS);
  const [activeSection, setActiveSection] =
    useState<NotesSectionId>("overview");
  const [practiceMode, setPracticeMode] = useState(false);
  const [revealedQAs, setRevealedQAs] = useState<Set<number>>(() => new Set());
  const [masteredQAs, setMasteredQAs] = useState<Set<number>>(() => new Set());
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
      }
      return next;
    });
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

  const toggleMasteredQA = useCallback((index: number) => {
    setMasteredQAs((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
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
    revealedQAs,
    masteredQAs,
    masteredCount,
    practicePercent,
    copiedGoogleDocs,
    isDownloadingDocx,
    exportError,
    toggleSection,
    toggleExpandAll,
    selectSection,
    togglePracticeMode,
    toggleRevealQA,
    toggleMasteredQA,
    handleCopyGoogleDocs,
    handleDownloadDocx,
  };
};
