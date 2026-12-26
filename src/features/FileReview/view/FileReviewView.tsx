"use client";

import { FILE_REVIEW_CONSTANTS } from "@/features/FileReview/model/constants/fileReviewView.constants";
import { useFileReview } from "@/features/FileReview/viewmodel/useFileReview";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import type { ScannedRepo } from "@/lib/types/repo.types";
import { WorkflowStepper } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import type { WorkflowStep } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { ContextBudgetCard } from "./components/ContextBudgetCard";
import { ExcludedFilesAccordion } from "./components/ExcludedFilesAccordion";
import { SelectedFilesList } from "./components/SelectedFilesList";
import { StatsCards } from "./components/StatsCards";

const noop = () => {};

export interface FileReviewViewProps {
  repo?: ScannedRepo;
  onContinue?: () => void;
  onChangeRepo?: () => void;
  onStepClick?: (step: WorkflowStep) => void;
}

export function FileReviewView({
  repo = DEMO_REPO,
  onContinue = noop,
  onChangeRepo = noop,
  onStepClick,
}: FileReviewViewProps) {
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
  } = useFileReview(repo);

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] dark:bg-background">
      <WorkflowStepper
        currentStep="files"
        repoLabel={`${repo.owner}/${repo.name}`}
        isSample={repo.source === "demo"}
        onStepClick={onStepClick}
      />

      <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-6 px-4 py-8 md:px-6 lg:grid-cols-[1fr_340px] lg:px-8">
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
            files={repo.highSignalFiles}
            expandedFilePath={expandedFilePath}
            onToggleFile={toggleFile}
            title={FILE_REVIEW_CONSTANTS.SELECTED_LIST.TITLE}
            hint={FILE_REVIEW_CONSTANTS.SELECTED_LIST.HINT}
            emptyMessage={FILE_REVIEW_CONSTANTS.SELECTED_LIST.EMPTY_MESSAGE}
            reasonLabel={FILE_REVIEW_CONSTANTS.SELECTED_LIST.REASON_LABEL}
            tokensLabel={FILE_REVIEW_CONSTANTS.SELECTED_LIST.TOKENS_LABEL}
          />

          <ExcludedFilesAccordion
            groups={repo.excludedNoise}
            excludedCount={excludedCount}
            isOpen={isExcludedOpen}
            onToggle={toggleExcluded}
            titlePrefix={FILE_REVIEW_CONSTANTS.EXCLUDED_ACCORDION.TITLE_PREFIX}
            emptyMessage={
              FILE_REVIEW_CONSTANTS.EXCLUDED_ACCORDION.EMPTY_MESSAGE
            }
            fileUnit={FILE_REVIEW_CONSTANTS.EXCLUDED_ACCORDION.FILE_UNIT}
            filesUnit={FILE_REVIEW_CONSTANTS.EXCLUDED_ACCORDION.FILES_UNIT}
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
          isTruncated={repo.isTruncated}
          truncatedNotice={FILE_REVIEW_CONSTANTS.BUDGET_CARD.TRUNCATED_NOTICE}
          continueLabel={
            FILE_REVIEW_CONSTANTS.BUDGET_CARD.CONTINUE_BUTTON_LABEL
          }
          changeRepoLabel={FILE_REVIEW_CONSTANTS.BUDGET_CARD.CHANGE_REPO_LABEL}
          onContinue={onContinue}
          onChangeRepo={onChangeRepo}
        />
      </div>
    </div>
  );
}
