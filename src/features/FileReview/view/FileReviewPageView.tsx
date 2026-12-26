"use client";

import { useFileReviewPage } from "@/features/FileReview/viewmodel/useFileReviewPage";
import { Alert } from "@/shared/components/Alert/Alert";
import { Button } from "@/shared/components/Button/Button";
import { Spinner } from "@/shared/components/Spinner/Spinner";
import { WorkflowStepper } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { FileReviewView } from "./FileReviewView";

export function FileReviewPageView() {
  const {
    repo,
    isLoading,
    error,
    requestedRepoUrl,
    handleContinue,
    handleChangeRepo,
    handleStepClick,
  } = useFileReviewPage();

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] dark:bg-background">
        <WorkflowStepper
          currentStep="files"
          repoLabel={requestedRepoUrl ?? "Scanning repository..."}
          onStepClick={handleStepClick}
        />
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-center gap-4 px-4 py-24 text-center md:px-6 lg:px-8">
          <Spinner size="lg" label="Scanning repository tree" />
          <p className="text-base font-semibold text-foreground">
            Scanning repository files...
          </p>
          <p className="max-w-md text-sm text-tertiary dark:text-foreground/70">
            Filtering out noise and selecting high-signal source files from{" "}
            <span className="font-mono text-foreground">
              {requestedRepoUrl}
            </span>
            .
          </p>
        </div>
      </div>
    );
  }

  if (error || !repo) {
    return (
      <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] dark:bg-background">
        <WorkflowStepper
          currentStep="files"
          repoLabel={requestedRepoUrl ?? "Repository error"}
          onStepClick={handleStepClick}
        />
        <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-16 md:px-6">
          <Alert tone="danger" title="Unable to scan repository">
            {error ?? "No repository data available."}
          </Alert>
          <div>
            <Button
              variant="outline"
              onClick={handleChangeRepo}
              className="min-h-[44px]"
            >
              Change repo
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <FileReviewView
      repo={repo}
      onContinue={handleContinue}
      onChangeRepo={handleChangeRepo}
      onStepClick={handleStepClick}
    />
  );
}
