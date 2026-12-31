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
import { Input } from "@/shared/components/Input/Input";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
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
  const [isContinuing, setIsContinuing] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState("");
  const [recoverySessionOnly, setRecoverySessionOnly] = useState(true);

  const hasExplicitRepo = repoProp !== undefined;
  const resolvedRepo = repoProp ?? page.repo ?? DEMO_REPO;
  const resolvedIsDemoMode = isDemoModeProp ?? page.isDemoMode;
  const resolvedOnContinue = onContinueProp ?? page.handleContinue;
  const resolvedOnChangeRepo = onChangeRepoProp ?? page.handleChangeRepo;
  const resolvedOnStepClick = onStepClickProp ?? page.handleStepClick;

  const handleContinueClick = () => {
    setIsContinuing(true);
    resolvedOnContinue();
  };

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
          repoLabel={
            page.requestedRepoUrl ??
            FILE_REVIEW_CONSTANTS.STATES.SCANNING_REPO_FALLBACK
          }
          onStepClick={resolvedOnStepClick}
        />
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-center gap-4 px-4 py-24 text-center md:px-6 lg:px-8">
          <Spinner
            size="lg"
            label={FILE_REVIEW_CONSTANTS.STATES.SCANNING_SPINNER_LABEL}
          />
          <p className="text-base font-semibold text-foreground">
            {FILE_REVIEW_CONSTANTS.STATES.SCANNING_HEADING}
          </p>
          <p className="max-w-md text-sm text-tertiary dark:text-foreground/70">
            {FILE_REVIEW_CONSTANTS.STATES.SCANNING_DESCRIPTION_PREFIX}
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
          repoLabel={
            page.requestedRepoUrl ??
            FILE_REVIEW_CONSTANTS.STATES.ERROR_REPO_FALLBACK
          }
          onStepClick={resolvedOnStepClick}
        />
        <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-16 md:px-6">
          <Alert
            tone="danger"
            title={FILE_REVIEW_CONSTANTS.STATES.ERROR_TITLE}
          >
            {page.error ?? FILE_REVIEW_CONSTANTS.STATES.ERROR_EMPTY_MESSAGE}
          </Alert>

          {page.errorCode === "RATE_LIMITED" && (
            <div className="space-y-3 rounded-lg border border-line bg-surface p-5">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-foreground">
                  {FILE_REVIEW_CONSTANTS.RATE_LIMIT_RECOVERY.HEADING}
                </h2>
                <p className="text-xs leading-relaxed text-tertiary">
                  {FILE_REVIEW_CONSTANTS.RATE_LIMIT_RECOVERY.DESCRIPTION}
                </p>
              </div>
              <Input
                type="password"
                size="md"
                isMonospace
                value={recoveryToken}
                onChange={(event) => setRecoveryToken(event.target.value)}
                placeholder={
                  FILE_REVIEW_CONSTANTS.RATE_LIMIT_RECOVERY.INPUT_PLACEHOLDER
                }
                aria-label={
                  FILE_REVIEW_CONSTANTS.RATE_LIMIT_RECOVERY.INPUT_LABEL
                }
                autoComplete="off"
                spellCheck={false}
              />
              <label className="flex cursor-pointer items-center gap-2 text-xs text-tertiary">
                <input
                  type="checkbox"
                  checked={recoverySessionOnly}
                  onChange={(event) =>
                    setRecoverySessionOnly(event.target.checked)
                  }
                  className="h-4 w-4 rounded border-line accent-primary"
                />
                <span>
                  {
                    FILE_REVIEW_CONSTANTS.RATE_LIMIT_RECOVERY
                      .SESSION_ONLY_LABEL
                  }
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="primary"
                  disabled={recoveryToken.trim().length === 0}
                  onClick={() =>
                    page.handleRetryWithToken(
                      recoveryToken,
                      recoverySessionOnly,
                    )
                  }
                  className="min-h-[44px]"
                >
                  {
                    FILE_REVIEW_CONSTANTS.RATE_LIMIT_RECOVERY
                      .RETRY_BUTTON_LABEL
                  }
                </Button>
                <Button
                  variant="outline"
                  onClick={resolvedOnChangeRepo}
                  className="min-h-[44px]"
                >
                  {FILE_REVIEW_CONSTANTS.BUDGET_CARD.CHANGE_REPO_LABEL}
                </Button>
              </div>
            </div>
          )}

          {page.errorCode !== "RATE_LIMITED" && (
            <div>
              <Button
                variant="outline"
                onClick={resolvedOnChangeRepo}
                className="min-h-[44px]"
              >
                {FILE_REVIEW_CONSTANTS.BUDGET_CARD.CHANGE_REPO_LABEL}
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const isSample = resolvedRepo.source === "demo" || resolvedIsDemoMode;
  const ContinueIcon = FILE_REVIEW_CONSTANTS.ICONS.CONTINUE;

  return (
    <div className="min-h-[calc(100svh-4rem)] w-full bg-background pb-24 lg:pb-16">
      <WorkflowStepper
        currentStep="files"
        repoLabel={`${resolvedRepo.owner}/${resolvedRepo.name}`}
        isSample={isSample}
        onStepClick={resolvedOnStepClick}
      />

      {isSample && (
        <div className="mx-auto flex max-w-[1400px] justify-end px-5 pt-4 md:px-8 xl:px-10">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsTourOpen(true)}
            className="min-h-[44px] text-xs font-medium text-tertiary hover:text-primary"
          >
            {FILE_REVIEW_CONSTANTS.STATES.TAKE_TOUR_LABEL}
          </Button>
        </div>
      )}

      <div
        data-tour="file-filtering"
        className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-6 px-5 py-6 md:px-8 xl:px-10 lg:grid-cols-[1fr_340px]"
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
          skippedFiles={resolvedRepo.skippedFiles}
          skippedFilesLabel={
            FILE_REVIEW_CONSTANTS.BUDGET_CARD.SKIPPED_FILES_LABEL
          }
          continueLabel={
            FILE_REVIEW_CONSTANTS.BUDGET_CARD.CONTINUE_BUTTON_LABEL
          }
          changeRepoLabel={FILE_REVIEW_CONSTANTS.BUDGET_CARD.CHANGE_REPO_LABEL}
          isContinuing={isContinuing}
          ContinueIcon={FILE_REVIEW_CONSTANTS.ICONS.CONTINUE}
          onContinue={handleContinueClick}
          onChangeRepo={resolvedOnChangeRepo}
        />
      </div>

      {/* Mobile sticky bottom action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isContinuing}
          rightIcon={<ContinueIcon className="h-4 w-4" />}
          onClick={handleContinueClick}
        >
          {FILE_REVIEW_CONSTANTS.BUDGET_CARD.CONTINUE_BUTTON_LABEL}
        </Button>
      </div>

      {isSample && (
        <DemoTour
          route="/files"
          isOpen={isTourOpen}
          autoStart={false}
          nextRoute={ROUTE_PATHS.KEY_DEMO}
          onNavigateNext={resolvedOnContinue}
          onOpenChange={setIsTourOpen}
        />
      )}
    </div>
  );
}
