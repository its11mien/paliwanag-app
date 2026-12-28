"use client";

import { useMemo, useState } from "react";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { NotesViewProps } from "@/features/Notes/model/types/notesView.types";
import {
  buildOverviewPillars,
  buildStackEntries,
  findNoteSection,
} from "@/features/Notes/model/utils/notesView.utils";
import { useNotes } from "@/features/Notes/viewmodel/useNotes";
import { useNotesPage } from "@/features/Notes/viewmodel/useNotesPage";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { Alert } from "@/shared/components/Alert/Alert";
import { Button } from "@/shared/components/Button/Button";
import { DemoTour } from "@/shared/components/DemoTour/DemoTour";
import { Spinner } from "@/shared/components/Spinner/Spinner";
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
  repo: repoProp,
  notes: notesProp,
  isDemoMode: isDemoModeProp,
  onStepClick: onStepClickProp,
}: NotesViewProps) {
  const page = useNotesPage();
  const [isTourOpen, setIsTourOpen] = useState(false);

  const hasExplicitData = repoProp !== undefined || notesProp !== undefined;
  const resolvedRepo = repoProp ?? page.repo ?? DEMO_REPO;
  const resolvedNotes = notesProp ?? page.notes ?? DEMO_NOTES;
  const resolvedIsDemoMode = isDemoModeProp ?? page.isDemoMode;
  const resolvedOnStepClick = onStepClickProp ?? page.handleStepClick;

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
  } = useNotes(resolvedNotes);

  const overviewSection = useMemo(
    () => findNoteSection(resolvedNotes, "overview"),
    [resolvedNotes],
  );
  const stackSection = useMemo(
    () => findNoteSection(resolvedNotes, "stack"),
    [resolvedNotes],
  );
  const dataFlowSection = useMemo(
    () => findNoteSection(resolvedNotes, "data_flow"),
    [resolvedNotes],
  );
  const tradeOffsSection = useMemo(
    () => findNoteSection(resolvedNotes, "trade_offs"),
    [resolvedNotes],
  );

  const overviewPillars = useMemo(
    () => buildOverviewPillars(overviewSection),
    [overviewSection],
  );
  const stackEntries = useMemo(
    () => buildStackEntries(stackSection),
    [stackSection],
  );

  if (!hasExplicitData && page.isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] dark:bg-background">
        <WorkflowStepper
          currentStep="notes"
          repoLabel="Generating notes..."
          onStepClick={resolvedOnStepClick}
        />
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-center gap-4 px-4 py-24 text-center md:px-6 lg:px-8">
          <Spinner size="lg" label="Generating interview cheat sheet" />
          <p className="text-base font-semibold text-foreground">
            Synthesizing What / How / Why interview notes...
          </p>
          <p className="max-w-md text-sm text-tertiary dark:text-foreground/70">
            Your browser is sending only the selected high-signal files straight
            to your chosen AI provider.
          </p>
        </div>
      </div>
    );
  }

  if (!hasExplicitData && (page.error || !page.repo || !page.notes)) {
    return (
      <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] dark:bg-background">
        <WorkflowStepper
          currentStep="notes"
          repoLabel="Generation failed"
          onStepClick={resolvedOnStepClick}
        />
        <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-16 md:px-6">
          <Alert tone="danger" title="Unable to generate interview notes">
            {page.error ?? "No generated notes are available."}
          </Alert>
          <div>
            <Button
              variant="outline"
              onClick={page.handleBackToKey}
              className="min-h-[44px]"
            >
              Back to AI key setup
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const repoLabel = `${resolvedRepo.owner}/${resolvedRepo.name}`;
  const isSample =
    resolvedRepo.source === "demo" || resolvedNotes.source === "demo";
  const fileCount = resolvedRepo.highSignalFiles.length;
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
        onStepClick={resolvedOnStepClick}
      />

      <NotesHeaderCard
        repoLabel={repoLabel}
        isSample={isSample}
        sampleBadgeLabel={NOTES_CONSTANTS.HEADER.SAMPLE_BADGE}
        startTourLabel={NOTES_CONSTANTS.HEADER.START_TOUR_LABEL}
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
        AlertIcon={NOTES_CONSTANTS.ICONS.ALERT}
        CheckIcon={NOTES_CONSTANTS.ICONS.CHECK}
        ChevronsDownIcon={NOTES_CONSTANTS.ICONS.CHEVRONS_DOWN}
        ChevronsUpIcon={NOTES_CONSTANTS.ICONS.CHEVRONS_UP}
        CompassIcon={NOTES_CONSTANTS.ICONS.COMPASS}
        CopyIcon={NOTES_CONSTANTS.ICONS.COPY}
        DownloadIcon={NOTES_CONSTANTS.ICONS.DOWNLOAD}
        GithubIcon={NOTES_CONSTANTS.ICONS.GITHUB}
        PracticeIcon={NOTES_CONSTANTS.ICONS.PRACTICE}
        onStartTour={() => setIsTourOpen(true)}
        onToggleExpandAll={toggleExpandAll}
        onTogglePracticeMode={togglePracticeMode}
        onCopyGoogleDocs={handleCopyGoogleDocs}
        onDownloadDocx={handleDownloadDocx}
      />

      <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-6 px-4 py-8 md:px-6 lg:grid-cols-[260px_1fr] lg:px-8">
        <NotesSidebarNav
          entries={NOTES_CONSTANTS.NAV_ENTRIES}
          sectionIcons={NOTES_CONSTANTS.SECTION_ICONS}
          ariaLabel={NOTES_CONSTANTS.NAV_ARIA_LABEL}
          activeSection={activeSection}
          onSelectSection={selectSection}
        />

        <div className="space-y-4">
          <CollapsibleSectionCard
            id="overview"
            dataTour="breakdown-sections"
            title={NOTES_CONSTANTS.NAV_ENTRIES[0].label}
            SectionIcon={NOTES_CONSTANTS.SECTION_ICONS.overview}
            ChevronUpIcon={NOTES_CONSTANTS.ICONS.CHEVRON_UP}
            ChevronDownIcon={NOTES_CONSTANTS.ICONS.CHEVRON_DOWN}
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
            SectionIcon={NOTES_CONSTANTS.SECTION_ICONS.stack}
            ChevronUpIcon={NOTES_CONSTANTS.ICONS.CHEVRON_UP}
            ChevronDownIcon={NOTES_CONSTANTS.ICONS.CHEVRON_DOWN}
            isExpanded={expandedSections.stack}
            onToggle={toggleSection}
          >
            <StackSectionContent entries={stackEntries} />
          </CollapsibleSectionCard>

          <CollapsibleSectionCard
            id="data-flow"
            dataTour="data-flow"
            title={NOTES_CONSTANTS.NAV_ENTRIES[2].label}
            SectionIcon={NOTES_CONSTANTS.SECTION_ICONS["data-flow"]}
            ChevronUpIcon={NOTES_CONSTANTS.ICONS.CHEVRON_UP}
            ChevronDownIcon={NOTES_CONSTANTS.ICONS.CHEVRON_DOWN}
            isExpanded={expandedSections["data-flow"]}
            onToggle={toggleSection}
          >
            <DataFlowSectionContent
              items={dataFlowSection?.items ?? []}
              dataFlow={dataFlowSection?.dataFlow}
              labels={{
                hintText: NOTES_CONSTANTS.DATA_FLOW.HINT_TEXT,
                resetViewLabel: NOTES_CONSTANTS.DATA_FLOW.RESET_VIEW_LABEL,
                takeawayHeading: NOTES_CONSTANTS.DATA_FLOW.TAKEAWAY_HEADING,
                codeSnippetHeading:
                  NOTES_CONSTANTS.DATA_FLOW.CODE_SNIPPET_HEADING,
                closeDetailLabel: NOTES_CONSTANTS.DATA_FLOW.CLOSE_DETAIL_LABEL,
                foundInCodeLabel: NOTES_CONSTANTS.EVIDENCE_BADGES.FOUND_IN_CODE,
                inferredLabel: NOTES_CONSTANTS.EVIDENCE_BADGES.INFERRED,
              }}
            />
          </CollapsibleSectionCard>

          <CollapsibleSectionCard
            id="trade-offs"
            title={NOTES_CONSTANTS.NAV_ENTRIES[3].label}
            SectionIcon={NOTES_CONSTANTS.SECTION_ICONS["trade-offs"]}
            ChevronUpIcon={NOTES_CONSTANTS.ICONS.CHEVRON_UP}
            ChevronDownIcon={NOTES_CONSTANTS.ICONS.CHEVRON_DOWN}
            isExpanded={expandedSections["trade-offs"]}
            onToggle={toggleSection}
          >
            <TradeOffsSectionContent
              items={tradeOffsSection?.items ?? []}
              sectionSummary={tradeOffsSection?.summary ?? ""}
              whatLabel={NOTES_CONSTANTS.TRADE_OFFS_LABELS.WHAT}
              howLabel={NOTES_CONSTANTS.TRADE_OFFS_LABELS.HOW}
              whyLabel={NOTES_CONSTANTS.TRADE_OFFS_LABELS.WHY}
              CodeIcon={NOTES_CONSTANTS.ICONS.CODE}
            />
          </CollapsibleSectionCard>

          <CollapsibleSectionCard
            id="interview-qas"
            dataTour="interview-qas"
            title={NOTES_CONSTANTS.NAV_ENTRIES[4].label}
            SectionIcon={NOTES_CONSTANTS.SECTION_ICONS["interview-qas"]}
            ChevronUpIcon={NOTES_CONSTANTS.ICONS.CHEVRON_UP}
            ChevronDownIcon={NOTES_CONSTANTS.ICONS.CHEVRON_DOWN}
            isExpanded={expandedSections["interview-qas"]}
            onToggle={toggleSection}
          >
            <InterviewQAsSectionContent
              qas={resolvedNotes.qas}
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
              CheckIcon={NOTES_CONSTANTS.ICONS.CHECK}
              ChevronDownIcon={NOTES_CONSTANTS.ICONS.CHEVRON_DOWN}
              ChevronUpIcon={NOTES_CONSTANTS.ICONS.CHEVRON_UP}
              CodeIcon={NOTES_CONSTANTS.ICONS.CODE}
              onToggleRevealQA={toggleRevealQA}
              onToggleMasteredQA={toggleMasteredQA}
            />
          </CollapsibleSectionCard>
        </div>
      </div>

      {(isSample || resolvedIsDemoMode) && (
        <DemoTour
          route="/notes"
          isOpen={isTourOpen}
          autoStart={resolvedIsDemoMode}
          onOpenChange={setIsTourOpen}
        />
      )}
    </div>
  );
}
