"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import type { AIProviderOption } from "@/features/KeySetup/model/types/keySetupView.types";
import { Button } from "@/shared/components/Button/Button";
import { Input } from "@/shared/components/Input/Input";

export interface ApiKeyCardProps {
  provider: AIProviderOption;
  labelSuffix: string;
  docsLinkLabel: string;
  placeholder: string;
  apiKey: string;
  showKey: boolean;
  showKeyLabel: string;
  hideKeyLabel: string;
  keyError: string | null;
  keyWarning?: string | null;
  isSampleMode: boolean;
  canGenerate: boolean;
  isGenerating?: boolean;
  generateButtonLabel: string;
  generateSampleButtonLabel: string;
  useOwnKeyLabel: string;
  backToSampleLabel?: string;
  sampleNoticeText: string;
  sampleDescriptionText?: string;
  storedLocallyHint: string;
  validatedPrefix?: string;
  clearButtonLabel: string;
  ExternalLinkIcon: IconType;
  EyeIcon: IconType;
  EyeOffIcon: IconType;
  GenerateIcon: IconType;
  CheckIcon: IconType;
  onApiKeyChange: (nextKey: string) => void;
  onToggleShowKey: () => void;
  onGenerate: () => void;
  onClearStoredKey: () => void;
  onSwitchToOwnKey?: () => void;
  onBackToSampleMode?: () => void;
}

export function ApiKeyCard({
  provider,
  labelSuffix,
  docsLinkLabel,
  placeholder,
  apiKey,
  showKey,
  showKeyLabel,
  hideKeyLabel,
  keyError,
  keyWarning = null,
  isSampleMode,
  canGenerate,
  isGenerating = false,
  generateButtonLabel,
  generateSampleButtonLabel,
  useOwnKeyLabel,
  backToSampleLabel = "Back to Sample mode",
  sampleNoticeText,
  sampleDescriptionText = "Explore the real sample notes immediately without adding an API key.",
  storedLocallyHint,
  validatedPrefix = "Key format looks valid · ",
  clearButtonLabel,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  GenerateIcon,
  CheckIcon,
  onApiKeyChange,
  onToggleShowKey,
  onGenerate,
  onClearStoredKey,
  onSwitchToOwnKey,
  onBackToSampleMode,
}: ApiKeyCardProps) {
  const inputId = useId();
  const isValidated = !isSampleMode && canGenerate && !keyError;

  if (isSampleMode) {
    return (
      <div className="space-y-4 rounded-lg border border-line bg-surface p-6">
        <div className="space-y-1.5">
          <p className="text-base font-semibold text-foreground">
            {sampleNoticeText}
          </p>
          <p className="text-sm text-tertiary">
            {sampleDescriptionText}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Button
            variant="primary"
            size="lg"
            isLoading={isGenerating}
            disabled={isGenerating}
            leftIcon={<GenerateIcon className="h-4 w-4" />}
            onClick={onGenerate}
          >
            {generateSampleButtonLabel}
          </Button>

          {onSwitchToOwnKey && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onSwitchToOwnKey}
              className="min-h-[44px] text-sm font-medium text-tertiary hover:text-primary"
            >
              {useOwnKeyLabel}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-sm font-semibold text-foreground"
        >
          {provider.name} {labelSuffix}
        </label>

        <a
          href={provider.docsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-primary transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span>{docsLinkLabel}</span>
          <ExternalLinkIcon aria-hidden="true" className="h-3.5 w-3.5" />
        </a>
      </div>

      <Input
        id={inputId}
        type={showKey ? "text" : "password"}
        size="lg"
        isMonospace
        value={apiKey}
        onChange={(event) => onApiKeyChange(event.target.value)}
        placeholder={placeholder}
        hint={isValidated ? undefined : storedLocallyHint}
        error={keyError ?? undefined}
        autoComplete="off"
        spellCheck={false}
        containerClassName="mt-3"
        rightAddon={
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleShowKey}
            aria-label={showKey ? hideKeyLabel : showKeyLabel}
            aria-pressed={showKey}
            className="h-9 w-9 text-tertiary hover:text-primary"
          >
            {showKey ? (
              <EyeOffIcon aria-hidden="true" className="h-4 w-4" />
            ) : (
              <EyeIcon aria-hidden="true" className="h-4 w-4" />
            )}
          </Button>
        }
      />

      {keyWarning && !keyError && (
        <p className="mt-2 text-xs font-medium text-warning">{keyWarning}</p>
      )}

      {isValidated && !keyWarning && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
          <CheckIcon aria-hidden="true" className="h-3.5 w-3.5" />
          <span>
            {validatedPrefix}
            {storedLocallyHint}
          </span>
        </p>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          variant="primary"
          size="lg"
          isLoading={isGenerating}
          disabled={!canGenerate || isGenerating}
          leftIcon={<GenerateIcon className="h-4 w-4" />}
          onClick={onGenerate}
          className="flex-1"
        >
          {generateButtonLabel}
        </Button>

        <Button
          variant="outline"
          size="lg"
          onClick={onClearStoredKey}
          disabled={apiKey.length === 0}
          className="shrink-0"
        >
          {clearButtonLabel}
        </Button>
      </div>

      {onBackToSampleMode && (
        <div className="mt-3 border-t border-line pt-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBackToSampleMode}
            className="min-h-[44px] text-sm font-medium text-tertiary hover:text-primary"
          >
            {backToSampleLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
