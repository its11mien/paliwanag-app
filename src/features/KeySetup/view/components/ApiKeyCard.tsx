"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import type { AIProviderOption } from "@/features/KeySetup/model/types/keySetupView.types";
import { Button } from "@/shared/components/Button/Button";
import { cn } from "@/shared/utils/cn.utils";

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
  const errorId = useId();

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

      <div
        className={cn(
          "mt-3 flex min-h-[44px] items-center rounded-xl border bg-background pl-3.5 pr-1 text-foreground transition-colors focus-within:ring-2 dark:bg-secondary/70",
          keyError
            ? "border-danger focus-within:border-danger focus-within:ring-danger/35"
            : "border-tertiary/30 focus-within:border-primary focus-within:ring-primary/35 dark:border-white/15",
        )}
      >
        <input
          id={inputId}
          type={showKey ? "text" : "password"}
          value={apiKey}
          onChange={(event) => onApiKeyChange(event.target.value)}
          placeholder={placeholder}
          aria-invalid={keyError ? true : undefined}
          aria-describedby={keyError ? errorId : undefined}
          autoComplete="off"
          spellCheck={false}
          className="min-h-[44px] w-full min-w-0 bg-transparent font-mono text-sm text-foreground placeholder:font-sans placeholder:text-tertiary focus:outline-none dark:placeholder:text-foreground/50"
        />
        <button
          type="button"
          onClick={onToggleShowKey}
          aria-label={showKey ? hideKeyLabel : showKeyLabel}
          aria-pressed={showKey}
          className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-tertiary transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer dark:text-foreground/70"
        >
          {showKey ? (
            <EyeOffIcon aria-hidden="true" className="h-4 w-4" />
          ) : (
            <EyeIcon aria-hidden="true" className="h-4 w-4" />
          )}
        </button>
      </div>

      {keyError && (
        <p
          id={errorId}
          role="alert"
          className="mt-3 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger"
        >
          {keyError}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          variant="primary"
          leftIcon={<GenerateIcon className="h-4 w-4" />}
          onClick={onGenerate}
          className="min-h-[44px] flex-1 rounded-xl px-5 font-semibold"
        >
          {generateButtonLabel}
        </Button>

        <Button
          variant="outline"
          onClick={onClearStoredKey}
          disabled={apiKey.length === 0}
          className="min-h-[44px] shrink-0 rounded-xl px-4"
        >
          {clearButtonLabel}
        </Button>
      </div>
    </div>
  );
}
