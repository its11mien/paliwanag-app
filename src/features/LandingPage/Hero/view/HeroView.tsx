"use client";

import { useCallback, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { HERO_CONSTANTS } from "@/features/LandingPage/Hero/model/constants/heroView.constants";
import type { HeroSubmitPayload } from "@/features/LandingPage/Hero/model/types/heroView.types";
import { useHeroRepoForm } from "@/features/LandingPage/Hero/viewmodel/useHeroRepoForm";
import { useSamplePreview } from "@/features/LandingPage/Hero/viewmodel/useSamplePreview";
import { Button } from "@/shared/components/Button/Button";
import { startDemoTourSession } from "@/shared/components/DemoTour/tourSession.utils";
import { Input } from "@/shared/components/Input/Input";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
import { SamplePreviewCard } from "./components/SamplePreviewCard";
import { TokenAccordion } from "./components/TokenAccordion";

export interface HeroViewProps {
  onScan?: (payload: HeroSubmitPayload) => void;
  onTryDemo?: () => void;
}

export function HeroView({ onScan, onTryDemo }: HeroViewProps) {
  const headlineId = useId();
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<"scan" | "demo" | null>(
    null,
  );

  const handleScanSuccess = useCallback(
    (payload: HeroSubmitPayload) => {
      setPendingAction("scan");
      onScan?.(payload);
      router.push(
        `${ROUTE_PATHS.FILES}?repo=${encodeURIComponent(payload.repo.normalizedUrl)}`,
      );
    },
    [onScan, router],
  );

  const handleDemoAction = useCallback(() => {
    setPendingAction("demo");
    startDemoTourSession(0);
    onTryDemo?.();
    router.push(ROUTE_PATHS.FILES_DEMO);
  }, [onTryDemo, router]);

  const {
    repoUrl,
    urlError,
    token,
    isSessionOnly,
    isTokenAccordionOpen,
    isTokenVisible,
    handleUrlChange,
    handleTokenChange,
    handleClearToken,
    toggleSessionOnly,
    handleEndSession,
    toggleTokenAccordion,
    toggleTokenVisibility,
    handleSubmit,
    handleTryDemo,
  } = useHeroRepoForm({
    onScan: handleScanSuccess,
    onTryDemo: handleDemoAction,
  });

  const { isAnswerRevealed, toggleAnswer } = useSamplePreview();
  const GithubIcon = HERO_CONSTANTS.ICONS.GITHUB;
  const ArrowRightIcon = HERO_CONSTANTS.ICONS.ARROW_RIGHT;

  return (
    <section
      aria-labelledby={headlineId}
      className="flex min-h-svh w-full items-center py-14 md:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8 xl:px-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <div className="space-y-4">
              <h1
                id={headlineId}
                className="max-w-3xl text-balance font-serif text-[clamp(36px,4.1vw,62px)] font-normal leading-[1.08] tracking-tight text-foreground"
              >
                {HERO_CONSTANTS.COPY.HEADLINE}
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-tertiary sm:text-lg lg:text-xl">
                {HERO_CONSTANTS.COPY.SUBHEADLINE}
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-3"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <Input
                  type="url"
                  size="lg"
                  isMonospace
                  value={repoUrl}
                  onChange={(event) => handleUrlChange(event.target.value)}
                  placeholder={HERO_CONSTANTS.FORM.REPO_INPUT_PLACEHOLDER}
                  aria-label={HERO_CONSTANTS.FORM.REPO_INPUT_LABEL}
                  error={urlError ?? undefined}
                  autoComplete="off"
                  spellCheck={false}
                  leftAddon={
                    <GithubIcon
                      aria-hidden="true"
                      className="h-5 w-5 text-tertiary"
                    />
                  }
                  containerClassName="flex-1"
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={pendingAction === "scan"}
                  disabled={pendingAction !== null}
                  rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                  className="shrink-0"
                >
                  {HERO_CONSTANTS.FORM.SCAN_BUTTON_LABEL}
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  variant="outline"
                  size="md"
                  isLoading={pendingAction === "demo"}
                  disabled={pendingAction !== null}
                  onClick={handleTryDemo}
                >
                  {HERO_CONSTANTS.TOP_ROW.DEMO_BUTTON_LABEL}
                </Button>

                <p className="text-sm text-tertiary">
                  {HERO_CONSTANTS.COPY.TRUST_LINE}
                </p>
              </div>
            </form>

            <TokenAccordion
              title={HERO_CONSTANTS.TOKEN_ACCORDION.TITLE}
              inputLabel={HERO_CONSTANTS.TOKEN_ACCORDION.INPUT_LABEL}
              inputPlaceholder={HERO_CONSTANTS.TOKEN_ACCORDION.INPUT_PLACEHOLDER}
              showTokenLabel={HERO_CONSTANTS.TOKEN_ACCORDION.SHOW_TOKEN_LABEL}
              hideTokenLabel={HERO_CONSTANTS.TOKEN_ACCORDION.HIDE_TOKEN_LABEL}
              clearButtonLabel={
                HERO_CONSTANTS.TOKEN_ACCORDION.CLEAR_BUTTON_LABEL
              }
              sessionOnlyLabel={
                HERO_CONSTANTS.TOKEN_ACCORDION.SESSION_ONLY_LABEL
              }
              endSessionLabel={HERO_CONSTANTS.TOKEN_ACCORDION.END_SESSION_LABEL}
              helperNote={HERO_CONSTANTS.TOKEN_ACCORDION.HELPER_NOTE}
              token={token}
              isSessionOnly={isSessionOnly}
              isOpen={isTokenAccordionOpen}
              isVisible={isTokenVisible}
              LockIcon={HERO_CONSTANTS.ICONS.LOCK}
              ChevronUpIcon={HERO_CONSTANTS.ICONS.CHEVRON_UP}
              ChevronDownIcon={HERO_CONSTANTS.ICONS.CHEVRON_DOWN}
              EyeIcon={HERO_CONSTANTS.ICONS.EYE}
              EyeOffIcon={HERO_CONSTANTS.ICONS.EYE_OFF}
              onToggleOpen={toggleTokenAccordion}
              onToggleVisibility={toggleTokenVisibility}
              onTokenChange={handleTokenChange}
              onClearToken={handleClearToken}
              onToggleSessionOnly={toggleSessionOnly}
              onEndSession={handleEndSession}
            />
          </div>

          <div className="lg:col-span-5">
            <SamplePreviewCard
              repoName={HERO_CONSTANTS.SAMPLE_PREVIEW.REPO_NAME}
              sampleBadge={HERO_CONSTANTS.SAMPLE_PREVIEW.SAMPLE_BADGE}
              decisionTitle={HERO_CONSTANTS.SAMPLE_PREVIEW.DECISION_TITLE}
              foundBadge={HERO_CONSTANTS.SAMPLE_PREVIEW.FOUND_BADGE}
              snippetPath={HERO_CONSTANTS.SAMPLE_PREVIEW.SNIPPET_PATH}
              snippetCode={HERO_CONSTANTS.SAMPLE_PREVIEW.SNIPPET_CODE}
              qaLabel={HERO_CONSTANTS.SAMPLE_PREVIEW.QA_LABEL}
              qaQuestion={HERO_CONSTANTS.SAMPLE_PREVIEW.QA_QUESTION}
              qaRevealLabel={HERO_CONSTANTS.SAMPLE_PREVIEW.QA_REVEAL_LABEL}
              qaHideLabel={HERO_CONSTANTS.SAMPLE_PREVIEW.QA_HIDE_LABEL}
              qaAnswer={HERO_CONSTANTS.SAMPLE_PREVIEW.QA_ANSWER}
              isAnswerRevealed={isAnswerRevealed}
              GithubIcon={HERO_CONSTANTS.ICONS.GITHUB}
              CodeIcon={HERO_CONSTANTS.ICONS.CODE}
              ChevronUpIcon={HERO_CONSTANTS.ICONS.CHEVRON_UP}
              ChevronDownIcon={HERO_CONSTANTS.ICONS.CHEVRON_DOWN}
              onToggleAnswer={toggleAnswer}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
