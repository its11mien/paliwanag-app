"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { NotesViewProps } from "@/features/Notes/model/types/notesView.types";
import {
  buildOverviewPillars,
  buildStackEntries,
  findNoteSection,
} from "@/features/Notes/model/utils/notesView.utils";
import { useNotes } from "@/features/Notes/viewmodel/useNotes";
import { useNotesPage } from "@/features/Notes/viewmodel/useNotesPage";
import {
  AI_PROVIDER_MODELS,
  getModelDisplayLabel,
} from "@/lib/ai/models.ai";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { buildKeylessPromptPack } from "@/lib/export/mcpPack.export";
import { estimateTextTokens } from "@/lib/github/transform.github";
import { Alert } from "@/shared/components/Alert/Alert";
import { Button } from "@/shared/components/Button/Button";
import { DemoTour } from "@/shared/components/DemoTour/DemoTour";
import { InlineCodeText } from "@/shared/components/InlineCodeText/InlineCodeText";
import { LoadingOverlay } from "@/shared/components/LoadingOverlay/LoadingOverlay";
import { SemanticCallout } from "@/shared/components/SemanticCallout/SemanticCallout";
import { WorkflowStepper } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { getStorageItem, setStorageItem } from "@/shared/utils/storage.utils";
import { CollapsibleSectionCard } from "./components/CollapsibleSectionCard";
import { DataFlowSectionContent } from "./components/DataFlowSectionContent";
import { EvidencePanel } from "./components/EvidencePanel";
import { InterviewQAsSectionContent } from "./components/InterviewQAsSectionContent";
import { NotesErrorCard } from "./components/NotesErrorCard";
import { NotesHeaderCard } from "./components/NotesHeaderCard";
import { NotesSidebarNav } from "./components/NotesSidebarNav";
import { OverviewSectionContent } from "./components/OverviewSectionContent";
import { StackSectionContent } from "./components/StackSectionContent";
import { TradeOffsSectionContent } from "./components/TradeOffsSectionContent";

const READ_GUIDE_STORAGE_KEY = "paliwanag_how_to_read_dismissed";
const emptySubscribe = () => () => {};
const getReadGuideClientSnapshot = (): boolean =>
  getStorageItem(READ_GUIDE_STORAGE_KEY) === "1";
const getReadGuideServerSnapshot = (): boolean => true;

export function NotesView({
  repo: repoProp,
  notes: notesProp,
  isDemoMode: isDemoModeProp,
  onStepClick: onStepClickProp,
}: NotesViewProps) {
  const page = useNotesPage();
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [dismissedLocally, setDismissedLocally] = useState(false);
  const storedDismissed = useSyncExternalStore(
    emptySubscribe,
    getReadGuideClientSnapshot,
    getReadGuideServerSnapshot,
  );
  const readGuideDismissed = dismissedLocally || storedDismissed;

  const handleDismissReadGuide = () => {
    setDismissedLocally(true);
    setStorageItem(READ_GUIDE_STORAGE_KEY, "1");
  };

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
  } = useNotes(resolvedNotes, resolvedRepo);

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

  const evidenceSummaryLabel = useMemo(() => {
    const allItems = [
      ...resolvedNotes.sections.flatMap((s) => s.items),
      ...resolvedNotes.qas,
    ];
    const foundCount = allItems.filter(
      (item) => item.tag === "found_in_code",
    ).length;
    return `${foundCount} of ${allItems.length} claims found in code`;
  }, [resolvedNotes]);

  if (!hasExplicitData && page.isLoading) {
    const providerLabel = getModelDisplayLabel(
      page.activeProvider,
      page.activeModelOverride ?? undefined,
    );
    const repoMetaSubtitle = `${resolvedRepo.owner}/${resolvedRepo.name} · ${providerLabel} · ${resolvedRepo.highSignalFiles.length} files`;
    const retryMessage =
      page.attemptInfo && page.attemptInfo.attempt > 1
        ? NOTES_CONSTANTS.ERROR_CARD.formatAttemptStatus(
            page.attemptInfo.attempt,
            page.attemptInfo.maxAttempts,
          )
        : null;

    const handleCopyFallbackPromptPack = async (): Promise<number | null> => {
      const pack = buildKeylessPromptPack(resolvedRepo);
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(pack);
      }
      return estimateTextTokens(pack);
    };

    return (
      <div className="min-h-[calc(100svh-4rem)] w-full bg-background">
        <WorkflowStepper
          currentStep="notes"
          repoLabel="Generating notes..."
          onStepClick={resolvedOnStepClick}
        />
        <LoadingOverlay
          isOpen={true}
          title={NOTES_CONSTANTS.LOADING_OVERLAY.TITLE}
          subtitle={repoMetaSubtitle}
          providerLabel={providerLabel}
          retryMessage={retryMessage}
          steps={NOTES_CONSTANTS.LOADING_OVERLAY.STEPS}
          currentStepIndex={page.generationStepIndex}
          cancelLabel={NOTES_CONSTANTS.ERROR_CARD.CANCEL_LABEL}
          onCancel={page.handleCancelGeneration}
          onRetry={page.handleRetry}
          onCopyPromptPack={handleCopyFallbackPromptPack}
        />
      </div>
    );
  }

  if (!hasExplicitData && (page.error || !page.repo || !page.notes)) {
    const resolvedErrorInfo = page.errorInfo ?? {
      kind: "bad_request" as const,
      message: page.error ?? "No generated notes are available.",
      provider: page.activeProvider,
      model:
        page.activeModelOverride ??
        AI_PROVIDER_MODELS[page.activeProvider].primaryModel,
    };

    return (
      <div className="min-h-[calc(100svh-4rem)] w-full bg-background">
        <WorkflowStepper
          currentStep="notes"
          repoLabel={
            page.repo
              ? `${page.repo.owner}/${page.repo.name}`
              : "Generation failed"
          }
          onStepClick={resolvedOnStepClick}
        />
        <div className="mx-auto flex max-w-xl flex-col gap-4 px-5 py-16 md:px-8">
          <NotesErrorCard
            key={`${resolvedErrorInfo.provider}:${resolvedErrorInfo.model}:${resolvedErrorInfo.kind}:${resolvedErrorInfo.retryAfterMs ?? 0}`}
            errorInfo={resolvedErrorInfo}
            scannedRepo={page.repo}
            storedProviders={page.storedProviders}
            ErrorIcon={NOTES_CONSTANTS.ICONS.ERROR}
            CopyIcon={NOTES_CONSTANTS.ICONS.COPY}
            CheckIcon={NOTES_CONSTANTS.ICONS.CHECK}
            DownloadIcon={NOTES_CONSTANTS.ICONS.DOWNLOAD}
            ExternalLinkIcon={NOTES_CONSTANTS.ICONS.EXTERNAL_LINK}
            RefreshIcon={NOTES_CONSTANTS.ICONS.REFRESH}
            onRetry={page.handleRetry}
            onTryFallbackModel={page.handleTryFallbackModel}
            onSwitchProvider={page.handleSwitchProvider}
            onBackToKey={page.handleBackToKey}
          />
        </div>
      </div>
    );
  }

  const repoLabel = `${resolvedRepo.owner}/${resolvedRepo.name}`;
  const isSample =
    resolvedRepo.source === "demo" || resolvedNotes.source === "demo";
  const fileCount =
    resolvedNotes.filesAnalyzed ?? resolvedRepo.highSignalFiles.length;
  const basedOnLabel = `${NOTES_CONSTANTS.HEADER.BASED_ON_PREFIX} ${fileCount} ${
    fileCount === 1
      ? NOTES_CONSTANTS.HEADER.FILE_UNIT
      : NOTES_CONSTANTS.HEADER.FILES_UNIT
  }`;
  const generatedDateLabel = resolvedNotes.generatedAt
    ? resolvedNotes.generatedAt.slice(0, 10)
    : undefined;

  const providerLabel = (() => {
    if (resolvedNotes.provider === "demo") {
      return resolvedNotes.model ?? resolvedNotes.provider;
    }
    const cfg = AI_PROVIDER_MODELS[resolvedNotes.provider];
    const displayModel = getModelDisplayLabel(
      resolvedNotes.provider,
      resolvedNotes.model,
    );
    if (resolvedNotes.model === cfg.fallbackModel) {
      return NOTES_CONSTANTS.HEADER.formatFallbackModelLabel(displayModel);
    }
    return displayModel;
  })();

  return (
    <div className="min-h-[calc(100svh-4rem)] w-full bg-background pb-16">
      <WorkflowStepper
        currentStep="notes"
        repoLabel={repoLabel}
        isSample={isSample}
        onStepClick={resolvedOnStepClick}
      />

      <NotesHeaderCard
        repoLabel={repoLabel}
        commitSha={resolvedNotes.commitSha ?? resolvedRepo.commitSha}
        branch={resolvedNotes.branch ?? resolvedRepo.defaultBranch}
        providerLabel={providerLabel}
        generatedDateLabel={generatedDateLabel}
        evidenceSummaryLabel={evidenceSummaryLabel}
        isSample={isSample}
        startTourLabel={NOTES_CONSTANTS.HEADER.START_TOUR_LABEL}
        regenerateLabel={NOTES_CONSTANTS.HEADER.REGENERATE_LABEL}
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
        CheckIcon={NOTES_CONSTANTS.ICONS.CHECK}
        ChevronsDownIcon={NOTES_CONSTANTS.ICONS.CHEVRONS_DOWN}
        ChevronsUpIcon={NOTES_CONSTANTS.ICONS.CHEVRONS_UP}
        CopyIcon={NOTES_CONSTANTS.ICONS.COPY}
        DownloadIcon={NOTES_CONSTANTS.ICONS.DOWNLOAD}
        GithubIcon={NOTES_CONSTANTS.ICONS.GITHUB}
        PracticeIcon={NOTES_CONSTANTS.ICONS.PRACTICE}
        RefreshIcon={NOTES_CONSTANTS.ICONS.REFRESH}
        onStartTour={() => setIsTourOpen(true)}
        onRegenerate={hasExplicitData ? undefined : page.handleRegenerate}
        onToggleExpandAll={toggleExpandAll}
        onTogglePracticeMode={togglePracticeMode}
        onCopyGoogleDocs={handleCopyGoogleDocs}
        onDownloadDocx={handleDownloadDocx}
      />

      {resolvedNotes.partialNote && (
        <div className="mx-auto max-w-[1400px] px-5 pt-4 md:px-8 xl:px-10">
          <Alert
            tone="warning"
            title={NOTES_CONSTANTS.HEADER.PARTIAL_NOTES_TITLE}
          >
            {resolvedNotes.partialNote}
          </Alert>
        </div>
      )}

      <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-8 px-5 py-8 md:px-8 xl:px-10 lg:grid-cols-[240px_minmax(0,1fr)]">
        <NotesSidebarNav
          entries={NOTES_CONSTANTS.NAV_ENTRIES.filter((entry) => {
            if (entry.id === "overview") return Boolean(overviewSection || resolvedNotes.tldr);
            if (entry.id === "stack") return Boolean(stackSection || resolvedNotes.architecture || resolvedNotes.readFirst?.length);
            if (entry.id === "data-flow") return Boolean(dataFlowSection);
            if (entry.id === "trade-offs") return Boolean(tradeOffsSection);
            if (entry.id === "interview-qas") return resolvedNotes.qas.length > 0;
            return true;
          })}
          sectionIcons={NOTES_CONSTANTS.SECTION_ICONS}
          ariaLabel={NOTES_CONSTANTS.NAV_ARIA_LABEL}
          activeSection={activeSection}
          onSelectSection={selectSection}
        />

        <div className="min-w-0 space-y-8">
          {!readGuideDismissed && (
            <div
              aria-label={NOTES_CONSTANTS.READ_GUIDE.ARIA_LABEL}
              className="flex flex-col justify-between gap-3 rounded-lg border border-line bg-surface px-5 py-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                  {NOTES_CONSTANTS.READ_GUIDE.HEADING}
                </p>
                <p className="text-sm leading-relaxed text-tertiary">
                  <strong className="font-medium text-foreground">
                    {NOTES_CONSTANTS.READ_GUIDE.FOUND_EMPHASIS}
                  </strong>
                  {NOTES_CONSTANTS.READ_GUIDE.FOUND_SUFFIX}
                  <strong className="font-medium text-foreground">
                    {NOTES_CONSTANTS.READ_GUIDE.INFERRED_EMPHASIS}
                  </strong>
                  {NOTES_CONSTANTS.READ_GUIDE.INFERRED_SUFFIX}
                  <strong className="font-medium text-foreground">
                    {NOTES_CONSTANTS.READ_GUIDE.SOURCE_EMPHASIS}
                  </strong>
                  {NOTES_CONSTANTS.READ_GUIDE.SOURCE_SUFFIX}
                  <strong className="font-medium text-foreground">
                    {NOTES_CONSTANTS.READ_GUIDE.PRACTICE_EMPHASIS}
                  </strong>
                  {NOTES_CONSTANTS.READ_GUIDE.PRACTICE_SUFFIX}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {isSample && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsTourOpen(true)}
                  >
                    {NOTES_CONSTANTS.HEADER.START_TOUR_LABEL}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDismissReadGuide}
                >
                  {NOTES_CONSTANTS.READ_GUIDE.DISMISS_LABEL}
                </Button>
              </div>
            </div>
          )}

          {/* 1. TL;DR */}
          {resolvedNotes.tldr && (
            <section
              id="tldr"
              aria-label={NOTES_CONSTANTS.SECTIONS.TLDR_ARIA_LABEL}
            >
              <SemanticCallout
                tone="say"
                label={NOTES_CONSTANTS.SECTIONS.TLDR_EYEBROW}
                Icon={NOTES_CONSTANTS.ICONS.CHECK}
                className="p-6"
              >
                <p className="text-base leading-relaxed text-text-1">
                  <InlineCodeText text={resolvedNotes.tldr.pitch30s} />
                </p>
                <p className="mt-3 border-t border-line pt-3 text-sm text-text-2">
                  <span className="font-semibold text-text-1">
                    {NOTES_CONSTANTS.SECTIONS.TLDR_ONE_LINER_PREFIX}
                  </span>
                  <InlineCodeText text={resolvedNotes.tldr.oneLiner} />
                </p>
              </SemanticCallout>
            </section>
          )}

          {/* 2. Overview */}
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
              markerKind={
                overviewSection?.items.some((i) => i.tag === "found_in_code")
                  ? "found_in_code"
                  : "inferred"
              }
              markerLabel={
                overviewSection?.items.some((i) => i.tag === "found_in_code")
                  ? NOTES_CONSTANTS.EVIDENCE_BADGES.FOUND_IN_CODE
                  : NOTES_CONSTANTS.EVIDENCE_BADGES.INFERRED
              }
              MarkerIcon={
                overviewSection?.items.some((i) => i.tag === "found_in_code")
                  ? NOTES_CONSTANTS.ICONS.CHECK
                  : NOTES_CONSTANTS.ICONS.ALERT
              }
            />
          </CollapsibleSectionCard>

          {/* 3. Architecture at a glance */}
          {resolvedNotes.architecture && (
            <section
              id="architecture"
              aria-label={NOTES_CONSTANTS.SECTIONS.ARCHITECTURE_HEADING}
              className="space-y-4 rounded-lg border border-line bg-surface p-6"
            >
              <h2 className="font-serif text-xl font-medium tracking-tight text-foreground">
                {NOTES_CONSTANTS.SECTIONS.ARCHITECTURE_HEADING}
              </h2>
              <ul className="divide-y divide-line">
                {resolvedNotes.architecture.folderTree.map((entry) => (
                  <li
                    key={entry.path}
                    className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:gap-4"
                  >
                    <span className="shrink-0 font-mono text-sm font-medium text-primary">
                      {entry.path}
                    </span>
                    <span className="text-sm text-tertiary">
                      <InlineCodeText text={entry.purpose} />
                    </span>
                  </li>
                ))}
              </ul>
              <p className="border-t border-line pt-3 text-sm leading-relaxed text-foreground/90">
                <span className="font-semibold text-foreground">
                  {NOTES_CONSTANTS.SECTIONS.REQUEST_LIFECYCLE_PREFIX}
                </span>
                <InlineCodeText text={resolvedNotes.architecture.requestLifecycle} />
              </p>
            </section>
          )}

          {/* 4. Stack */}
          {stackSection && (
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
          )}

          {/* 5. Data Flow */}
          {dataFlowSection && (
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
                items={dataFlowSection.items}
                dataFlow={dataFlowSection.dataFlow}
                repoFiles={resolvedRepo.highSignalFiles}
                allTreePaths={resolvedRepo.allTreePaths}
                repoKey={repoLabel}
                repoUrl={resolvedRepo.url}
                commitSha={resolvedNotes.commitSha ?? resolvedRepo.commitSha}
                defaultBranch={resolvedNotes.branch ?? resolvedRepo.defaultBranch}
                readFirst={resolvedNotes.readFirst}
                onSelectEvidence={selectEvidence}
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
          )}

          {/* 6. Read these files first */}
          {resolvedNotes.readFirst && resolvedNotes.readFirst.length > 0 && (
            <section
              id="read-first"
              aria-label={NOTES_CONSTANTS.SECTIONS.READ_FIRST_HEADING}
              className="space-y-4 rounded-lg border border-line bg-surface p-6"
            >
              <h2 className="font-serif text-xl font-medium tracking-tight text-foreground">
                {NOTES_CONSTANTS.SECTIONS.READ_FIRST_HEADING}
              </h2>
              <ol className="divide-y divide-line">
                {resolvedNotes.readFirst.map((entry, idx) => (
                  <li
                    key={entry.path}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between"
                  >
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          selectEvidence({
                            title: `Reading order #${idx + 1}`,
                            tag: "found_in_code",
                            fileRef: entry.path,
                            summary: entry.why,
                          })
                        }
                        className="font-mono text-sm font-medium text-primary underline-offset-4 hover:underline cursor-pointer"
                      >
                        {idx + 1}. {entry.path}
                      </button>
                      <p className="text-sm text-tertiary">
                        <InlineCodeText text={entry.why} />
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-tertiary">
                      {entry.readTime}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* 7. Trade-offs */}
          {tradeOffsSection && (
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
                items={tradeOffsSection.items}
                sectionSummary={tradeOffsSection.summary}
                whatLabel={NOTES_CONSTANTS.TRADE_OFFS_LABELS.WHAT}
                howLabel={NOTES_CONSTANTS.TRADE_OFFS_LABELS.HOW}
                whyLabel={NOTES_CONSTANTS.TRADE_OFFS_LABELS.WHY}
                CodeIcon={NOTES_CONSTANTS.ICONS.CODE}
                CheckIcon={NOTES_CONSTANTS.ICONS.CHECK}
                AlertIcon={NOTES_CONSTANTS.ICONS.ALERT}
                ArrowRightIcon={NOTES_CONSTANTS.ICONS.ARROW_RIGHT}
                onSelectEvidence={selectEvidence}
              />
            </CollapsibleSectionCard>
          )}

          {/* 8. Interview Q&A (10) */}
          {resolvedNotes.qas.length > 0 && (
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
                filterMissedOnly={filterMissedOnly}
                revealedQAs={revealedQAs}
                masteredQAs={masteredQAs}
                reviewAgainQAs={reviewAgainQAs}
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
                AlertIcon={NOTES_CONSTANTS.ICONS.ALERT}
                HelpIcon={NOTES_CONSTANTS.ICONS.HELP}
                ChevronDownIcon={NOTES_CONSTANTS.ICONS.CHEVRON_DOWN}
                ChevronUpIcon={NOTES_CONSTANTS.ICONS.CHEVRON_UP}
                CodeIcon={NOTES_CONSTANTS.ICONS.CODE}
                onToggleRevealQA={toggleRevealQA}
                onToggleMasteredQA={toggleMasteredQA}
                onToggleReviewAgainQA={toggleReviewAgainQA}
                onToggleFilterMissedOnly={toggleFilterMissedOnly}
                onSelectEvidence={selectEvidence}
              />
            </CollapsibleSectionCard>
          )}

          {/* 9. Glossary */}
          {resolvedNotes.glossary && resolvedNotes.glossary.length > 0 && (
            <section
              id="glossary"
              aria-label={NOTES_CONSTANTS.SECTIONS.GLOSSARY_HEADING}
              className="space-y-4 rounded-lg border border-line bg-surface p-6"
            >
              <h2 className="font-serif text-xl font-medium tracking-tight text-foreground">
                {NOTES_CONSTANTS.SECTIONS.GLOSSARY_HEADING}
              </h2>
              <dl className="divide-y divide-line">
                {resolvedNotes.glossary.map((entry) => (
                  <div key={entry.term} className="space-y-1 py-3 first:pt-0 last:pb-0">
                    <dt className="font-mono text-sm font-semibold text-foreground">
                      {entry.term}
                    </dt>
                    <dd className="text-sm leading-relaxed text-tertiary">
                      <InlineCodeText text={entry.definition} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* 10. Gaps & caveats */}
          {resolvedNotes.gaps && resolvedNotes.gaps.length > 0 && (
            <section
              id="gaps"
              aria-label={NOTES_CONSTANTS.SECTIONS.GAPS_HEADING}
            >
              <SemanticCallout
                tone="caution"
                label={NOTES_CONSTANTS.SECTIONS.GAPS_HEADING}
                Icon={NOTES_CONSTANTS.ICONS.ALERT}
                className="p-6"
              >
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-text-2">
                  {resolvedNotes.gaps.map((gap) => (
                    <li key={gap}>
                      <InlineCodeText text={gap} />
                    </li>
                  ))}
                </ul>
              </SemanticCallout>
            </section>
          )}
        </div>

        <EvidencePanel
          evidence={selectedEvidence}
          repoFullName={resolvedNotes.repoFullName}
          commitSha={resolvedNotes.commitSha ?? resolvedRepo.commitSha}
          branch={resolvedNotes.branch ?? resolvedRepo.defaultBranch}
          foundInCodeLabel={NOTES_CONSTANTS.EVIDENCE_BADGES.FOUND_IN_CODE}
          inferredLabel={NOTES_CONSTANTS.EVIDENCE_BADGES.INFERRED}
          CloseIcon={NOTES_CONSTANTS.ICONS.CLOSE}
          ExternalLinkIcon={NOTES_CONSTANTS.ICONS.EXTERNAL_LINK}
          CodeIcon={NOTES_CONSTANTS.ICONS.CODE}
          onClose={() => selectEvidence(null)}
        />
      </div>

      {(isSample || resolvedIsDemoMode) && (
        <DemoTour
          route="/notes"
          isOpen={isTourOpen}
          autoStart={false}
          onOpenChange={setIsTourOpen}
        />
      )}
    </div>
  );
}
