"use client";

import { useState } from "react";
import { KEY_SETUP_CONSTANTS } from "@/features/KeySetup/model/constants/keySetupView.constants";
import type { KeySetupViewProps } from "@/features/KeySetup/model/types/keySetupView.types";
import { useKeySetup } from "@/features/KeySetup/viewmodel/useKeySetup";
import { useKeySetupPage } from "@/features/KeySetup/viewmodel/useKeySetupPage";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { Button } from "@/shared/components/Button/Button";
import { DemoTour } from "@/shared/components/DemoTour/DemoTour";
import { LoadingOverlay } from "@/shared/components/LoadingOverlay/LoadingOverlay";
import { WorkflowStepper } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { ApiKeyCard } from "./components/ApiKeyCard";
import { NoKeyFallbackCard } from "./components/NoKeyFallbackCard";
import { ProviderCardGrid } from "./components/ProviderCardGrid";

export function KeySetupView({
  repo: repoProp,
  isDemoMode: isDemoModeProp,
  onGenerate: onGenerateProp,
  onStepClick: onStepClickProp,
  onJoinWaitlist,
}: KeySetupViewProps) {
  const page = useKeySetupPage();
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const repo = repoProp ?? page.repo ?? DEMO_REPO;
  const isDemoMode = isDemoModeProp ?? page.isDemoMode;
  const onGenerate = onGenerateProp ?? page.handleGenerate;
  const onStepClick = onStepClickProp ?? page.handleStepClick;
  const {
    selectedProvider,
    activeProviderOption,
    apiKey,
    showKey,
    keyError,
    isSampleMode,
    canGenerate,
    copiedPrompt,
    waitlistJoined,
    selectProvider,
    handleApiKeyChange,
    toggleShowKey,
    clearStoredKey,
    handleGenerate,
    handleCopyPromptPack,
    handleJoinWaitlist,
  } = useKeySetup({ repo, isDemoMode, onGenerate, onJoinWaitlist });

  const TourIcon = KEY_SETUP_CONSTANTS.ICONS.TOUR;
  const ShieldIcon = KEY_SETUP_CONSTANTS.ICONS.SHIELD;

  const handleGenerateClick = () => {
    const payload = handleGenerate();
    if (payload) {
      setIsGenerating(true);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] dark:bg-background">
      <WorkflowStepper
        currentStep="key"
        repoLabel={`${repo.owner}/${repo.name}`}
        isSample={isSampleMode}
        onStepClick={onStepClick}
      />

      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 md:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              {KEY_SETUP_CONSTANTS.HEADER.HEADING}
            </h1>
            <p className="text-sm leading-relaxed text-tertiary sm:text-base dark:text-foreground/75">
              {KEY_SETUP_CONSTANTS.HEADER.SUBTITLE_PREFIX}
              <strong className="font-semibold text-foreground">
                {KEY_SETUP_CONSTANTS.HEADER.SUBTITLE_EMPHASIS}
              </strong>
            </p>
          </div>

          {(isSampleMode || isDemoMode) && (
            <Button
              variant="pill"
              size="xs"
              leftIcon={<TourIcon className="h-3.5 w-3.5" />}
              onClick={() => setIsTourOpen(true)}
            >
              Start Tour
            </Button>
          )}
        </div>

        <div data-tour="key-setup" className="space-y-6">
          <ProviderCardGrid
            providers={KEY_SETUP_CONSTANTS.PROVIDERS}
            selectedProvider={selectedProvider}
            groupAriaLabel={KEY_SETUP_CONSTANTS.PROVIDER_GROUP_ARIA_LABEL}
            CheckIcon={KEY_SETUP_CONSTANTS.ICONS.CHECK}
            onSelectProvider={selectProvider}
          />

          <ApiKeyCard
            provider={activeProviderOption}
            labelSuffix={KEY_SETUP_CONSTANTS.KEY_CARD.LABEL_SUFFIX}
            docsLinkLabel={KEY_SETUP_CONSTANTS.KEY_CARD.DOCS_LINK_LABEL}
            placeholder={
              isSampleMode
                ? KEY_SETUP_CONSTANTS.KEY_CARD.SAMPLE_PLACEHOLDER
                : activeProviderOption.livePlaceholder
            }
            apiKey={apiKey}
            showKey={showKey}
            showKeyLabel={KEY_SETUP_CONSTANTS.KEY_CARD.SHOW_KEY_LABEL}
            hideKeyLabel={KEY_SETUP_CONSTANTS.KEY_CARD.HIDE_KEY_LABEL}
            keyError={keyError}
            isSampleMode={isSampleMode}
            canGenerate={canGenerate}
            isGenerating={isGenerating}
            generateButtonLabel={
              KEY_SETUP_CONSTANTS.KEY_CARD.GENERATE_BUTTON_LABEL
            }
            clearButtonLabel={KEY_SETUP_CONSTANTS.KEY_CARD.CLEAR_BUTTON_LABEL}
            ExternalLinkIcon={KEY_SETUP_CONSTANTS.ICONS.EXTERNAL_LINK}
            EyeIcon={KEY_SETUP_CONSTANTS.ICONS.EYE}
            EyeOffIcon={KEY_SETUP_CONSTANTS.ICONS.EYE_OFF}
            GenerateIcon={KEY_SETUP_CONSTANTS.ICONS.GENERATE}
            onApiKeyChange={handleApiKeyChange}
            onToggleShowKey={toggleShowKey}
            onGenerate={handleGenerateClick}
            onClearStoredKey={clearStoredKey}
          />
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-success/20 bg-success-soft/80 px-4 py-3.5 text-sm text-foreground dark:border-[#5EE6B0]/25 dark:bg-[#5EE6B0]/10">
          <ShieldIcon
            aria-hidden="true"
            className="mt-0.5 h-5 w-5 shrink-0 text-success dark:text-[#5EE6B0]"
          />
          <p className="leading-relaxed">
            {KEY_SETUP_CONSTANTS.PRIVACY_CALLOUT.TEXT}
          </p>
        </div>

        <NoKeyFallbackCard
          title={KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.TITLE}
          description={KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.DESCRIPTION}
          copyPromptLabel={
            KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.COPY_PROMPT_LABEL
          }
          copiedPromptLabel={
            KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.COPIED_PROMPT_LABEL
          }
          waitlistButtonLabel={
            KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.WAITLIST_BUTTON_LABEL
          }
          waitlistConfirmedNote={
            KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.WAITLIST_CONFIRMED_NOTE
          }
          copiedPrompt={copiedPrompt}
          waitlistJoined={waitlistJoined}
          CheckIcon={KEY_SETUP_CONSTANTS.ICONS.CHECK}
          CopyIcon={KEY_SETUP_CONSTANTS.ICONS.COPY}
          onCopyPromptPack={handleCopyPromptPack}
          onJoinWaitlist={handleJoinWaitlist}
        />
      </div>
      {(isSampleMode || isDemoMode) && (
        <DemoTour
          route="/key"
          isOpen={isTourOpen}
          autoStart={isDemoMode}
          onOpenChange={setIsTourOpen}
        />
      )}

      <LoadingOverlay
        isOpen={isGenerating && !isSampleMode}
        title={KEY_SETUP_CONSTANTS.LOADING_OVERLAY.TITLE}
        subtitle={KEY_SETUP_CONSTANTS.LOADING_OVERLAY.SUBTITLE}
        steps={KEY_SETUP_CONSTANTS.LOADING_OVERLAY.STEPS}
        currentStepIndex={0}
      />
    </div>
  );
}
