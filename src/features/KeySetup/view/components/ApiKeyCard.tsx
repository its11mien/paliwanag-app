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
  isSampleMode: boolean;
  canGenerate: boolean;
  isGenerating?: boolean;
  generateButtonLabel: string;
  clearButtonLabel: string;
  ExternalLinkIcon: IconType;
  EyeIcon: IconType;
  EyeOffIcon: IconType;
  GenerateIcon: IconType;
  onApiKeyChange: (nextKey: string) => void;
  onToggleShowKey: () => void;
  onGenerate: () => void;
  onClearStoredKey: () => void;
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
  isSampleMode,
  canGenerate,
  isGenerating = false,
  generateButtonLabel,
  clearButtonLabel,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  GenerateIcon,
  onApiKeyChange,
  onToggleShowKey,
  onGenerate,
  onClearStoredKey,
}: ApiKeyCardProps) {
  const inputId = useId();

  return (
    <div className="rounded-2xl border border-black/10 bg-white p-5 transition-colors sm:p-6 dark:border-white/10 dark:bg-[#0F2820]">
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
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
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
        disabled={isSampleMode}
        value={isSampleMode ? "" : apiKey}
        onChange={(event) => onApiKeyChange(event.target.value)}
        placeholder={placeholder}
        error={keyError ?? undefined}
        autoComplete="off"
        spellCheck={false}
        containerClassName="mt-3"
        className="text-sm placeholder:font-sans placeholder:text-tertiary dark:placeholder:text-foreground/50"
        rightAddon={
          <Button
            variant="ghost"
            size="icon"
            disabled={isSampleMode}
            onClick={onToggleShowKey}
            aria-label={showKey ? hideKeyLabel : showKeyLabel}
            aria-pressed={showKey}
            className="text-tertiary hover:bg-primary/10 hover:text-primary dark:text-foreground/70"
          >
            {showKey ? (
              <EyeOffIcon aria-hidden="true" className="h-4 w-4" />
            ) : (
              <EyeIcon aria-hidden="true" className="h-4 w-4" />
            )}
          </Button>
        }
      />

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          variant="primary"
          isLoading={isGenerating}
          disabled={!canGenerate || isGenerating}
          leftIcon={<GenerateIcon className="h-4 w-4" />}
          onClick={onGenerate}
          className="min-h-[44px] flex-1 rounded-xl px-5 font-semibold"
        >
          {generateButtonLabel}
        </Button>

        <Button
          variant="outline"
          onClick={onClearStoredKey}
          disabled={isSampleMode || apiKey.length === 0}
          className="min-h-[44px] shrink-0 rounded-xl px-4"
        >
          {clearButtonLabel}
        </Button>
      </div>
    </div>
  );
}
