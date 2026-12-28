"use client";

import { useCallback, useId } from "react";
import { useRouter } from "next/navigation";
import { HERO_CONSTANTS } from "@/features/LandingPage/Hero/model/constants/heroView.constants";
import type { HeroSubmitPayload } from "@/features/LandingPage/Hero/model/types/heroView.types";
import { useHeroRepoForm } from "@/features/LandingPage/Hero/viewmodel/useHeroRepoForm";
import { useSamplePreview } from "@/features/LandingPage/Hero/viewmodel/useSamplePreview";
import { Badge } from "@/shared/components/Badge/Badge";
import { Button } from "@/shared/components/Button/Button";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
import { cn } from "@/shared/utils/cn.utils";
import { SamplePreviewCard } from "./components/SamplePreviewCard";
import { TokenAccordion } from "./components/TokenAccordion";

export interface HeroViewProps {
  onScan?: (payload: HeroSubmitPayload) => void;
  onTryDemo?: () => void;
}

export function HeroView({ onScan, onTryDemo }: HeroViewProps) {
  const headlineId = useId();
  const errorId = useId();
  const router = useRouter();

  const handleScanSuccess = useCallback(
    (payload: HeroSubmitPayload) => {
      onScan?.(payload);
      router.push(
        `${ROUTE_PATHS.FILES}?repo=${encodeURIComponent(payload.repo.normalizedUrl)}`,
      );
    },
    [onScan, router],
  );

  const handleDemoAction = useCallback(() => {
    onTryDemo?.();
    router.push(ROUTE_PATHS.FILES_DEMO);
  }, [onTryDemo, router]);

  const {
    repoUrl,
    urlError,
    token,
    isTokenAccordionOpen,
    isTokenVisible,
    handleUrlChange,
    handleTokenChange,
    handleClearToken,
    toggleTokenAccordion,
    toggleTokenVisibility,
    handleSubmit,
    handleTryDemo,
  } = useHeroRepoForm({
    onScan: handleScanSuccess,
    onTryDemo: handleDemoAction,
  });

  const { isAnswerRevealed, toggleAnswer } = useSamplePreview();
  const DemoIcon = HERO_CONSTANTS.ICONS.DEMO;
  const GithubIcon = HERO_CONSTANTS.ICONS.GITHUB;
  const ArrowRightIcon = HERO_CONSTANTS.ICONS.ARROW_RIGHT;

  return (
    <section
      aria-labelledby={headlineId}
      className="flex min-h-[calc(100vh-4rem)] w-full items-center py-8 md:py-12"
    >
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-8 px-4 md:px-6 lg:gap-10 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Badge
            tone="primary"
            withDot
            className="border border-primary/25 px-3 py-1.5 text-xs sm:text-sm"
          >
            {HERO_CONSTANTS.TOP_ROW.PILL_LABEL}
          </Badge>

          <Button
            variant="outline"
            leftIcon={<DemoIcon className="h-4 w-4 text-primary" />}
            onClick={handleTryDemo}
            className="min-h-[44px] rounded-xl px-4"
          >
            {HERO_CONSTANTS.TOP_ROW.DEMO_BUTTON_LABEL}
          </Button>
        </div>

        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <div className="space-y-4">
              <h1
                id={headlineId}
                className="max-w-2xl text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[56px] lg:leading-[1.08]"
              >
                {HERO_CONSTANTS.COPY.HEADLINE}
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-tertiary sm:text-lg dark:text-foreground/75">
                {HERO_CONSTANTS.COPY.SUBHEADLINE}
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-3"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                <div
                  className={cn(
                    "flex min-h-[44px] h-12 flex-1 items-center gap-3 rounded-xl border border-tertiary/30 bg-background px-3.5 text-foreground transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/35 dark:border-tertiary/40 dark:bg-secondary/50",
                    urlError &&
                      "border-danger focus-within:border-danger focus-within:ring-danger/35",
                  )}
                >
                  <GithubIcon
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 text-tertiary dark:text-foreground/60"
                  />
                  <input
                    type="url"
                    value={repoUrl}
                    onChange={(event) => handleUrlChange(event.target.value)}
                    placeholder={HERO_CONSTANTS.FORM.REPO_INPUT_PLACEHOLDER}
                    aria-label={HERO_CONSTANTS.FORM.REPO_INPUT_LABEL}
                    aria-invalid={urlError ? true : undefined}
                    aria-describedby={urlError ? errorId : undefined}
                    autoComplete="off"
                    spellCheck={false}
                    className="h-full min-h-[44px] w-full min-w-0 bg-transparent font-mono text-sm text-foreground placeholder:text-tertiary focus:outline-none dark:placeholder:text-foreground/50"
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                  className="min-h-[44px] h-12 shrink-0 rounded-xl px-6 text-sm font-semibold"
                >
                  {HERO_CONSTANTS.FORM.SCAN_BUTTON_LABEL}
                </Button>
              </div>

              {urlError && (
                <p
                  id={errorId}
                  role="alert"
                  className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger"
                >
                  {urlError}
                </p>
              )}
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
              helperNote={HERO_CONSTANTS.TOKEN_ACCORDION.HELPER_NOTE}
              token={token}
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
