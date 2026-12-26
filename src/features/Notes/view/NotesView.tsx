"use client";

import { useMemo } from "react";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { NotesViewProps } from "@/features/Notes/model/types/notesView.types";
import {
  buildOverviewPillars,
  buildStackEntries,
  findNoteSection,
} from "@/features/Notes/model/utils/notesView.utils";
import { useNotes } from "@/features/Notes/viewmodel/useNotes";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { WorkflowStepper } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { CollapsibleSectionCard } from "./components/CollapsibleSectionCard";
import { DataFlowSectionContent } from "./components/DataFlowSectionContent";
import { InterviewQAsSectionContent } from "./components/InterviewQAsSectionContent";
import { NotesHeaderCard } from "./components/NotesHeaderCard";
import { NotesSidebarNav } from "./components/NotesSidebarNav";
import { OverviewSectionContent } from "./components/OverviewSectionContent";
import { StackSectionContent } from "./components/StackSectionContent";
import { TradeOffsSectionContent } from "./components/TradeOffsSectionContent";

export function NotesView({
  repo = DEMO_REPO,
  notes = DEMO_NOTES,
  onStepClick,
}: NotesViewProps) {
  const {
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
  } = useNotes(notes);

  const overviewSection = useMemo(
    () => findNoteSection(notes, "overview"),
    [notes],
  );
  const stackSection = useMemo(() => findNoteSection(notes, "stack"), [notes]);
  const dataFlowSection = useMemo(
    () => findNoteSection(notes, "data_flow"),
    [notes],
  );
  const tradeOffsSection = useMemo(
    () => findNoteSection(notes, "trade_offs"),
    [notes],
  );

  const overviewPillars = useMemo(
    () => buildOverviewPillars(overviewSection),
    [overviewSection],
  );
  const stackEntries = useMemo(
    () => buildStackEntries(stackSection),
    [stackSection],
  );

  const repoLabel = `${repo.owner}/${repo.name}`;
  const isSample = repo.source === "demo" || notes.source === "demo";
  const fileCount = repo.highSignalFiles.length;
  const basedOnLabel = `${NOTES_CONSTANTS.HEADER.BASED_ON_PREFIX} ${fileCount} ${
    fileCount === 1
      ? NOTES_CONSTANTS.HEADER.FILE_UNIT
      : NOTES_CONSTANTS.HEADER.FILES_UNIT
  }`;

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] pb-16 dark:bg-background">
      <WorkflowStepper
        currentStep="notes"
        repoLabel={repoLabel}
        isSample={isSample}
        onStepClick={onStepClick}
      />

      <NotesHeaderCard
        repoLabel={repoLabel}
        isSample={isSample}
        sampleBadgeLabel={NOTES_CONSTANTS.HEADER.SAMPLE_BADGE}
        basedOnLabel={basedOnLabel}
        title={NOTES_CONSTANTS.HEADER.TITLE}
        allExpanded={allExpanded}
        expandAllLabel={NOTES_CONSTANTS.HEADER.EXPAND_ALL_LABEL}
        collapseAllLabel={NOTES_CONSTANTS.HEADER.COLLAPSE_ALL_LABEL}
        practiceMode={practiceMode}
        practiceModeLabel={NOTES_CONSTANTS.HEADER.PRACTICE_MODE_LABEL}
        copiedGoogleDocs={copiedGoogleDocs}
        copyGoogleDocsLabel={NOTES_CONSTANTS.HEADER.COPY_GDOCS_LABEL}
        copiedGoogleDocsLabel={NOTES_CONSTANTS.HEADER.COPIED_GDOCS_LABEL}
        isDownloadingDocx={isDownloadingDocx}
        downloadDocxLabel={NOTES_CONSTANTS.HEADER.DOWNLOAD_DOCX_LABEL}
        downloadingDocxLabel={NOTES_CONSTANTS.HEADER.DOWNLOADING_DOCX_LABEL}
        disclaimer={NOTES_CONSTANTS.HEADER.DISCLAIMER}
        exportError={exportError}
        onToggleExpandAll={toggleExpandAll}
        onTogglePracticeMode={togglePracticeMode}
        onCopyGoogleDocs={handleCopyGoogleDocs}
        onDownloadDocx={handleDownloadDocx}
      />

      <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-6 px-4 py-8 md:px-6 lg:grid-cols-[260px_1fr] lg:px-8">
        <NotesSidebarNav
          entries={NOTES_CONSTANTS.NAV_ENTRIES}
          ariaLabel={NOTES_CONSTANTS.NAV_ARIA_LABEL}
          activeSection={activeSection}
          onSelectSection={selectSection}
        />

        <div className="space-y-4">
          <CollapsibleSectionCard
            id="overview"
            title={NOTES_CONSTANTS.NAV_ENTRIES[0].label}
            icon="overview"
            isExpanded={expandedSections.overview}
            onToggle={toggleSection}
          >
            <OverviewSectionContent
              summary={overviewSection?.summary}
              pillars={overviewPillars}
            />
          </CollapsibleSectionCard>

          <CollapsibleSectionCard
            id="stack"
            title={NOTES_CONSTANTS.NAV_ENTRIES[1].label}
            icon="stack"
            isExpanded={expandedSections.stack}
            onToggle={toggleSection}
          >
            <StackSectionContent entries={stackEntries} />
          </CollapsibleSectionCard>

          <CollapsibleSectionCard
            id="data-flow"
            title={NOTES_CONSTANTS.NAV_ENTRIES[2].label}
            icon="data-flow"
            isExpanded={expandedSections["data-flow"]}
            onToggle={toggleSection}
          >
            <DataFlowSectionContent items={dataFlowSection?.items ?? []} />
          </CollapsibleSectionCard>

          <CollapsibleSectionCard
            id="trade-offs"
            title={NOTES_CONSTANTS.NAV_ENTRIES[3].label}
            icon="trade-offs"
            isExpanded={expandedSections["trade-offs"]}
            onToggle={toggleSection}
          >
            <TradeOffsSectionContent
              items={tradeOffsSection?.items ?? []}
              sectionSummary={tradeOffsSection?.summary ?? ""}
              whatLabel={NOTES_CONSTANTS.TRADE_OFFS_LABELS.WHAT}
              howLabel={NOTES_CONSTANTS.TRADE_OFFS_LABELS.HOW}
              whyLabel={NOTES_CONSTANTS.TRADE_OFFS_LABELS.WHY}
            />
          </CollapsibleSectionCard>

          <CollapsibleSectionCard
            id="interview-qas"
            title={NOTES_CONSTANTS.NAV_ENTRIES[4].label}
            icon="interview-qas"
            isExpanded={expandedSections["interview-qas"]}
            onToggle={toggleSection}
          >
            <InterviewQAsSectionContent
              qas={notes.qas}
              practiceMode={practiceMode}
              revealedQAs={revealedQAs}
              masteredQAs={masteredQAs}
              masteredCount={masteredCount}
              practicePercent={practicePercent}
              practiceProgressLabel={NOTES_CONSTANTS.QA.PRACTICE_PROGRESS_LABEL}
              gotItSuffix={NOTES_CONSTANTS.QA.GOT_IT_SUFFIX}
              revealLabel={NOTES_CONSTANTS.QA.REVEAL_LABEL}
              hideLabel={NOTES_CONSTANTS.QA.HIDE_LABEL}
              markMasteredLabel={NOTES_CONSTANTS.QA.MARK_MASTERED_LABEL}
              masteredLabel={NOTES_CONSTANTS.QA.MASTERED_LABEL}
              progressAriaLabel={NOTES_CONSTANTS.QA.PROGRESS_ARIA_LABEL}
              onToggleRevealQA={toggleRevealQA}
              onToggleMasteredQA={toggleMasteredQA}
            />
          </CollapsibleSectionCard>
        </div>
      </div>
    </div>
  );
}
