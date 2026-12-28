"use client";

import { useState } from "react";
import { FILE_REVIEW_CONSTANTS } from "@/features/FileReview/model/constants/fileReviewView.constants";
import { useFileReview } from "@/features/FileReview/viewmodel/useFileReview";
import { useFileReviewPage } from "@/features/FileReview/viewmodel/useFileReviewPage";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import type { ScannedRepo } from "@/lib/types/repo.types";
import { Alert } from "@/shared/components/Alert/Alert";
import { Button } from "@/shared/components/Button/Button";
import { DemoTour } from "@/shared/components/DemoTour/DemoTour";
import { Spinner } from "@/shared/components/Spinner/Spinner";
import { WorkflowStepper } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import type { WorkflowStep } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { ContextBudgetCard } from "./components/ContextBudgetCard";
import { ExcludedFilesAccordion } from "./components/ExcludedFilesAccordion";
import { SelectedFilesList } from "./components/SelectedFilesList";
import { StatsCards } from "./components/StatsCards";

export interface FileReviewViewProps {
  repo?: ScannedRepo;
  isDemoMode?: boolean;
  onContinue?: () => void;
  onChangeRepo?: () => void;
  onStepClick?: (step: WorkflowStep) => void;
}

export function FileReviewView({
  repo: repoProp,
  isDemoMode: isDemoModeProp,
  onContinue: onContinueProp,
  onChangeRepo: onChangeRepoProp,
  onStepClick: onStepClickProp,
}: FileReviewViewProps) {
  const page = useFileReviewPage();
  const [isTourOpen, setIsTourOpen] = useState(false);

  const hasExplicitRepo = repoProp !== undefined;
  const resolvedRepo = repoProp ?? page.repo ?? DEMO_REPO;
  const resolvedIsDemoMode = isDemoModeProp ?? page.isDemoMode;
  const resolvedOnContinue = onContinueProp ?? page.handleContinue;
  const resolvedOnChangeRepo = onChangeRepoProp ?? page.handleChangeRepo;
  const resolvedOnStepClick = onStepClickProp ?? page.handleStepClick;

  const {
    totalFound,
    selectedCount,
    excludedCount,
    budgetPercent,
    formattedTokenBudget,
    expandedFilePath,
    isExcludedOpen,
    toggleFile,
    toggleExcluded,
  } = useFileReview(resolvedRepo);

  if (!hasExplicitRepo && page.isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] dark:bg-background">
        <WorkflowStepper
          currentStep="files"
          repoLabel={page.requestedRepoUrl ?? "Scanning repository..."}
          onStepClick={resolvedOnStepClick}
        />
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-center gap-4 px-4 py-24 text-center md:px-6 lg:px-8">
          <Spinner size="lg" label="Scanning repository tree" />
          <p className="text-base font-semibold text-foreground">
            Scanning repository files...
          </p>
          <p className="max-w-md text-sm text-tertiary dark:text-foreground/70">
            Filtering out noise and selecting high-signal source files from{" "}
            <span className="font-mono text-foreground">
              {page.requestedRepoUrl}
            </span>
            .
          </p>
        </div>
      </div>
    );
  }

  if (!hasExplicitRepo && (page.error || !page.repo)) {
    return (
      <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] dark:bg-background">
        <WorkflowStepper
          currentStep="files"
          repoLabel={page.requestedRepoUrl ?? "Repository error"}
          onStepClick={resolvedOnStepClick}
        />
        <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-16 md:px-6">
          <Alert tone="danger" title="Unable to scan repository">
            {page.error ?? "No repository data available."}
          </Alert>
          <div>
            <Button
              variant="outline"
              onClick={resolvedOnChangeRepo}
              className="min-h-[44px]"
            >
              Change repo
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const isSample = resolvedRepo.source === "demo" || resolvedIsDemoMode;
  const TourIcon = FILE_REVIEW_CONSTANTS.ICONS.TOUR;

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] dark:bg-background">
      <WorkflowStepper
        currentStep="files"
        repoLabel={`${resolvedRepo.owner}/${resolvedRepo.name}`}
        isSample={isSample}
        onStepClick={resolvedOnStepClick}
      />

      {isSample && (
        <div className="mx-auto flex max-w-[1400px] justify-end px-4 pt-4 md:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setIsTourOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/8 px-3 py-1 text-xs font-medium text-primary transition-colors hover:border-primary/50 hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer dark:border-[#5EE6B0]/30 dark:bg-[#5EE6B0]/10 dark:text-[#5EE6B0] dark:hover:border-[#5EE6B0]/55 dark:hover:bg-[#5EE6B0]/20"
          >
            <TourIcon aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Start Tour</span>
          </button>
        </div>
      )}

      <div
        data-tour="file-filtering"
        className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-6 px-4 py-8 md:px-6 lg:grid-cols-[1fr_340px] lg:px-8"
      >
        <div className="space-y-6">
          <StatsCards
            totalFound={totalFound}
            selectedCount={selectedCount}
            excludedCount={excludedCount}
            foundSuffix={FILE_REVIEW_CONSTANTS.STATS.FOUND_SUFFIX}
            foundSubtitle={FILE_REVIEW_CONSTANTS.STATS.FOUND_SUBTITLE}
            selectedSuffix={FILE_REVIEW_CONSTANTS.STATS.SELECTED_SUFFIX}
            selectedSubtitle={FILE_REVIEW_CONSTANTS.STATS.SELECTED_SUBTITLE}
            excludedSuffix={FILE_REVIEW_CONSTANTS.STATS.EXCLUDED_SUFFIX}
            excludedSubtitle={FILE_REVIEW_CONSTANTS.STATS.EXCLUDED_SUBTITLE}
          />

          <SelectedFilesList
            files={resolvedRepo.highSignalFiles}
            expandedFilePath={expandedFilePath}
            onToggleFile={toggleFile}
            title={FILE_REVIEW_CONSTANTS.SELECTED_LIST.TITLE}
            hint={FILE_REVIEW_CONSTANTS.SELECTED_LIST.HINT}
            emptyMessage={FILE_REVIEW_CONSTANTS.SELECTED_LIST.EMPTY_MESSAGE}
            reasonLabel={FILE_REVIEW_CONSTANTS.SELECTED_LIST.REASON_LABEL}
            tokensLabel={FILE_REVIEW_CONSTANTS.SELECTED_LIST.TOKENS_LABEL}
            FileIcon={FILE_REVIEW_CONSTANTS.ICONS.FILE}
            ChevronUpIcon={FILE_REVIEW_CONSTANTS.ICONS.CHEVRON_UP}
            ChevronDownIcon={FILE_REVIEW_CONSTANTS.ICONS.CHEVRON_DOWN}
          />

          <ExcludedFilesAccordion
            groups={resolvedRepo.excludedNoise}
            excludedCount={excludedCount}
            isOpen={isExcludedOpen}
            onToggle={toggleExcluded}
            titlePrefix={FILE_REVIEW_CONSTANTS.EXCLUDED_ACCORDION.TITLE_PREFIX}
            emptyMessage={
              FILE_REVIEW_CONSTANTS.EXCLUDED_ACCORDION.EMPTY_MESSAGE
            }
            fileUnit={FILE_REVIEW_CONSTANTS.EXCLUDED_ACCORDION.FILE_UNIT}
            filesUnit={FILE_REVIEW_CONSTANTS.EXCLUDED_ACCORDION.FILES_UNIT}
            FilterIcon={FILE_REVIEW_CONSTANTS.ICONS.FILTER}
            ChevronUpIcon={FILE_REVIEW_CONSTANTS.ICONS.CHEVRON_UP}
            ChevronDownIcon={FILE_REVIEW_CONSTANTS.ICONS.CHEVRON_DOWN}
          />
        </div>

        <ContextBudgetCard
          title={FILE_REVIEW_CONSTANTS.BUDGET_CARD.TITLE}
          subtitle={FILE_REVIEW_CONSTANTS.BUDGET_CARD.SUBTITLE}
          estimatedTokensLabel={
            FILE_REVIEW_CONSTANTS.BUDGET_CARD.ESTIMATED_TOKENS_LABEL
          }
          formattedTokenBudget={formattedTokenBudget}
          budgetPercent={budgetPercent}
          progressAriaLabel={
            FILE_REVIEW_CONSTANTS.BUDGET_CARD.PROGRESS_ARIA_LABEL
          }
          isTruncated={resolvedRepo.isTruncated}
          truncatedNotice={FILE_REVIEW_CONSTANTS.BUDGET_CARD.TRUNCATED_NOTICE}
          continueLabel={
            FILE_REVIEW_CONSTANTS.BUDGET_CARD.CONTINUE_BUTTON_LABEL
          }
          changeRepoLabel={FILE_REVIEW_CONSTANTS.BUDGET_CARD.CHANGE_REPO_LABEL}
          ContinueIcon={FILE_REVIEW_CONSTANTS.ICONS.CONTINUE}
          onContinue={resolvedOnContinue}
          onChangeRepo={resolvedOnChangeRepo}
        />
      </div>

      {isSample && (
        <DemoTour
          route="/files"
          isOpen={isTourOpen}
          autoStart={resolvedIsDemoMode}
          onOpenChange={setIsTourOpen}
        />
      )}
    </div>
  );
}
