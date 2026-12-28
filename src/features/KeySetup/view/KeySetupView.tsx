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
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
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
  const [preferOwnKey, setPreferOwnKey] = useState(false);

  const repo = repoProp ?? page.repo ?? DEMO_REPO;
  const isDemoMode = isDemoModeProp ?? page.isDemoMode;
  const onGenerate = onGenerateProp ?? page.handleGenerate;
  const onStepClick = onStepClickProp ?? page.handleStepClick;

  const effectiveSampleMode =
    !preferOwnKey && (repo.source === "demo" || isDemoMode);

  const {
    selectedProvider,
    activeProviderOption,
    apiKey,
    showKey,
    keyError,
    keyWarning,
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
  } = useKeySetup({
    repo: preferOwnKey ? { ...repo, source: "live" } : repo,
    isDemoMode: effectiveSampleMode,
    onGenerate,
    onJoinWaitlist,
  });

  const ShieldIcon = KEY_SETUP_CONSTANTS.ICONS.SHIELD;

  const handleGenerateClick = () => {
    const payload = handleGenerate();
    if (payload) {
      setIsGenerating(true);
    }
  };

  return (
    <div className="min-h-[calc(100svh-4rem)] w-full bg-background pb-16">
      <WorkflowStepper
        currentStep="key"
        repoLabel={`${repo.owner}/${repo.name}`}
        isSample={effectiveSampleMode}
        onStepClick={onStepClick}
      />

      <div className="mx-auto max-w-3xl space-y-6 px-5 py-10 md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              {KEY_SETUP_CONSTANTS.HEADER.HEADING}
            </h1>
            <p className="text-sm leading-relaxed text-tertiary sm:text-base">
              {KEY_SETUP_CONSTANTS.HEADER.SUBTITLE_PREFIX}
              <strong className="font-medium text-foreground">
                {KEY_SETUP_CONSTANTS.HEADER.SUBTITLE_EMPHASIS}
              </strong>
            </p>
          </div>

          {(effectiveSampleMode || isDemoMode) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsTourOpen(true)}
              className="min-h-[44px] text-xs font-medium text-tertiary hover:text-primary"
            >
              {KEY_SETUP_CONSTANTS.HEADER.TAKE_TOUR_LABEL}
            </Button>
          )}
        </div>

        <div data-tour="key-setup" className="space-y-5">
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
            placeholder={activeProviderOption.livePlaceholder}
            apiKey={apiKey}
            showKey={showKey}
            showKeyLabel={KEY_SETUP_CONSTANTS.KEY_CARD.SHOW_KEY_LABEL}
            hideKeyLabel={KEY_SETUP_CONSTANTS.KEY_CARD.HIDE_KEY_LABEL}
            keyError={keyError}
            keyWarning={keyWarning}
            isSampleMode={effectiveSampleMode}
            canGenerate={canGenerate}
            isGenerating={isGenerating}
            generateButtonLabel={
              KEY_SETUP_CONSTANTS.KEY_CARD.GENERATE_BUTTON_LABEL
            }
            generateSampleButtonLabel={
              KEY_SETUP_CONSTANTS.KEY_CARD.GENERATE_SAMPLE_LABEL
            }
            useOwnKeyLabel={KEY_SETUP_CONSTANTS.KEY_CARD.USE_OWN_KEY_LABEL}
            backToSampleLabel={
              KEY_SETUP_CONSTANTS.KEY_CARD.BACK_TO_SAMPLE_LABEL
            }
            sampleNoticeText={KEY_SETUP_CONSTANTS.KEY_CARD.SAMPLE_NOTICE}
            sampleDescriptionText={
              KEY_SETUP_CONSTANTS.KEY_CARD.SAMPLE_DESCRIPTION
            }
            storedLocallyHint={
              KEY_SETUP_CONSTANTS.KEY_CARD.STORED_LOCALLY_HINT
            }
            validatedPrefix={KEY_SETUP_CONSTANTS.KEY_CARD.VALIDATED_PREFIX}
            clearButtonLabel={KEY_SETUP_CONSTANTS.KEY_CARD.CLEAR_BUTTON_LABEL}
            ExternalLinkIcon={KEY_SETUP_CONSTANTS.ICONS.EXTERNAL_LINK}
            EyeIcon={KEY_SETUP_CONSTANTS.ICONS.EYE}
            EyeOffIcon={KEY_SETUP_CONSTANTS.ICONS.EYE_OFF}
            GenerateIcon={KEY_SETUP_CONSTANTS.ICONS.GENERATE}
            CheckIcon={KEY_SETUP_CONSTANTS.ICONS.CHECK}
            onApiKeyChange={handleApiKeyChange}
            onToggleShowKey={toggleShowKey}
            onGenerate={handleGenerateClick}
            onClearStoredKey={clearStoredKey}
            onSwitchToOwnKey={() => setPreferOwnKey(true)}
            onBackToSampleMode={
              preferOwnKey && (repo.source === "demo" || isDemoMode)
                ? () => setPreferOwnKey(false)
                : undefined
            }
          />
        </div>

        <div className="flex items-start gap-3 rounded-lg border border-line bg-surface px-4 py-3.5 text-sm text-tertiary">
          <ShieldIcon
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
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

      {(effectiveSampleMode || isDemoMode) && (
        <DemoTour
          route="/key"
          isOpen={isTourOpen}
          autoStart={false}
          nextRoute={ROUTE_PATHS.NOTES_DEMO}
          onNavigateNext={() => handleGenerateClick()}
          onOpenChange={setIsTourOpen}
        />
      )}

      <LoadingOverlay
        isOpen={isGenerating && !effectiveSampleMode}
        title={KEY_SETUP_CONSTANTS.LOADING_OVERLAY.TITLE}
        subtitle={KEY_SETUP_CONSTANTS.LOADING_OVERLAY.SUBTITLE}
        steps={KEY_SETUP_CONSTANTS.LOADING_OVERLAY.STEPS}
        currentStepIndex={0}
        onCancel={() => setIsGenerating(false)}
      />
    </div>
  );
}
