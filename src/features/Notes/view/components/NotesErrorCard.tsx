"use client";

import { useEffect, useState } from "react";
import type { IconType } from "react-icons";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { NotesErrorInfo } from "@/features/Notes/viewmodel/useNotesPage";
import { AI_PROVIDER_MODELS } from "@/lib/ai/models.ai";
import { buildKeylessPromptPack } from "@/lib/export/mcpPack.export";
import type { AiProvider } from "@/lib/types/byok.types";
import type { ScannedRepo } from "@/lib/types/repo.types";
import { Button } from "@/shared/components/Button/Button";
import { Input } from "@/shared/components/Input/Input";
import { SemanticCallout } from "@/shared/components/SemanticCallout/SemanticCallout";

const ALL_PROVIDERS: readonly AiProvider[] = ["gemini", "openai", "anthropic"];

export interface NotesErrorCardProps {
  errorInfo: NotesErrorInfo;
  scannedRepo: ScannedRepo | null;
  storedProviders: readonly AiProvider[];
  ErrorIcon: IconType;
  CopyIcon: IconType;
  CheckIcon: IconType;
  DownloadIcon: IconType;
  ExternalLinkIcon: IconType;
  RefreshIcon: IconType;
  onRetry: () => void;
  onTryFallbackModel: () => void;
  onSwitchProvider: (provider: AiProvider, apiKeyOverride?: string) => void;
  onBackToKey: () => void;
}

const resolveErrorTitle = (
  errorInfo: NotesErrorInfo,
  providerName: string,
): string => {
  const { ERROR_CARD } = NOTES_CONSTANTS;
  switch (errorInfo.kind) {
    case "busy":
      return ERROR_CARD.formatBusyTitle(providerName);
    case "rate_limit_temp":
      return ERROR_CARD.RATE_LIMIT_TITLE;
    case "quota_billing":
      return ERROR_CARD.QUOTA_TITLE;
    case "auth":
      return ERROR_CARD.AUTH_TITLE;
    case "network":
      return ERROR_CARD.formatNetworkTitle(providerName);
    case "timeout":
      return ERROR_CARD.TIMEOUT_TITLE;
    case "aborted":
      return ERROR_CARD.ABORTED_TITLE;
    default:
      return ERROR_CARD.GENERIC_TITLE;
  }
};

export function NotesErrorCard({
  errorInfo,
  scannedRepo,
  storedProviders,
  ErrorIcon,
  CopyIcon,
  CheckIcon,
  DownloadIcon,
  ExternalLinkIcon,
  RefreshIcon,
  onRetry,
  onTryFallbackModel,
  onSwitchProvider,
  onBackToKey,
}: NotesErrorCardProps) {
  const { ERROR_CARD } = NOTES_CONSTANTS;
  const providerConfig = AI_PROVIDER_MODELS[errorInfo.provider];
  const isAlreadyFallback = errorInfo.model === providerConfig.fallbackModel;
  const otherProviders = ALL_PROVIDERS.filter((p) => p !== errorInfo.provider);

  const initialCountdownSeconds =
    errorInfo.kind === "rate_limit_temp" && errorInfo.retryAfterMs
      ? Math.max(0, Math.ceil(errorInfo.retryAfterMs / 1_000))
      : 0;

  const [countdownSeconds, setCountdownSeconds] = useState(
    initialCountdownSeconds,
  );
  const [copiedPromptPack, setCopiedPromptPack] = useState(false);
  const [clipboardFailed, setClipboardFailed] = useState(false);
  const [showProviderPicker, setShowProviderPicker] = useState(false);
  const [selectedSwitchProvider, setSelectedSwitchProvider] =
    useState<AiProvider>(otherProviders[0] ?? "openai");
  const [switchApiKey, setSwitchApiKey] = useState("");

  useEffect(() => {
    if (countdownSeconds <= 0) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setCountdownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [countdownSeconds]);

  const handleCopyPromptPack = async () => {
    if (!scannedRepo) {
      return;
    }
    const promptPackText = buildKeylessPromptPack(scannedRepo);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(promptPackText);
      setClipboardFailed(false);
      setCopiedPromptPack(true);
      window.setTimeout(() => setCopiedPromptPack(false), 2500);
    } catch {
      setClipboardFailed(true);
    }
  };

  const handleDownloadPromptPack = () => {
    if (!scannedRepo) {
      return;
    }
    const promptPackText = buildKeylessPromptPack(scannedRepo);
    const blob = new Blob([promptPackText], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${scannedRepo.name}-prompt-pack.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const title = resolveErrorTitle(errorInfo, providerConfig.name);
  const canCopyPromptPack = Boolean(scannedRepo);
  const selectedSwitchHasStoredKey = storedProviders.includes(
    selectedSwitchProvider,
  );
  const selectedSwitchConfig = AI_PROVIDER_MODELS[selectedSwitchProvider];

  const renderCopyPromptPackButton = (variant: "primary" | "outline") =>
    canCopyPromptPack ? (
      <Button
        variant={variant}
        leftIcon={
          copiedPromptPack ? (
            <CheckIcon className="h-4 w-4" />
          ) : (
            <CopyIcon className="h-4 w-4" />
          )
        }
        onClick={handleCopyPromptPack}
      >
        {copiedPromptPack
          ? ERROR_CARD.COPIED_PROMPT_PACK_LABEL
          : ERROR_CARD.COPY_PROMPT_PACK_LABEL}
      </Button>
    ) : null;

  return (
    <div className="space-y-4 rounded-lg border border-line bg-surface p-6">
      <SemanticCallout tone="error" label={title} Icon={ErrorIcon} tinted>
        <p className="font-medium text-text-1">{ERROR_CARD.SUBTITLE}</p>
        <p className="mt-1 text-xs text-text-2">{errorInfo.message}</p>
      </SemanticCallout>

      <div className="flex flex-wrap items-center gap-2.5">
        {errorInfo.kind === "busy" && (
          <>
            <Button
              variant="primary"
              leftIcon={<RefreshIcon className="h-4 w-4" />}
              onClick={onRetry}
            >
              {ERROR_CARD.RETRY_LABEL}
            </Button>
            {!isAlreadyFallback && (
              <Button variant="outline" onClick={onTryFallbackModel}>
                {ERROR_CARD.formatTryFallbackModel(providerConfig.fallbackLabel)}
              </Button>
            )}
            {renderCopyPromptPackButton("outline")}
          </>
        )}

        {errorInfo.kind === "rate_limit_temp" && (
          <>
            <Button
              variant="primary"
              disabled={countdownSeconds > 0}
              leftIcon={<RefreshIcon className="h-4 w-4" />}
              onClick={onRetry}
            >
              {countdownSeconds > 0
                ? ERROR_CARD.formatRetryInSeconds(countdownSeconds)
                : ERROR_CARD.RETRY_LABEL}
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowProviderPicker((prev) => !prev)}
            >
              {ERROR_CARD.TRY_ANOTHER_PROVIDER_LABEL}
            </Button>
            {renderCopyPromptPackButton("outline")}
          </>
        )}

        {errorInfo.kind === "quota_billing" && (
          <>
            {renderCopyPromptPackButton("primary")}
            <Button
              variant="outline"
              onClick={() => setShowProviderPicker((prev) => !prev)}
            >
              {ERROR_CARD.USE_ANOTHER_PROVIDER_LABEL}
            </Button>
            <a
              href={providerConfig.billingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-line bg-surface px-4 text-sm font-medium text-text-1 transition-colors hover:bg-surface-2"
            >
              <span>{ERROR_CARD.CHECK_BILLING_LABEL}</span>
              <ExternalLinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </>
        )}

        {errorInfo.kind === "auth" && (
          <>
            <Button variant="primary" onClick={onBackToKey}>
              {ERROR_CARD.FIX_KEY_LABEL}
            </Button>
            {renderCopyPromptPackButton("outline")}
          </>
        )}

        {errorInfo.kind === "network" && (
          <>
            <Button
              variant="primary"
              leftIcon={<RefreshIcon className="h-4 w-4" />}
              onClick={onRetry}
            >
              {ERROR_CARD.RETRY_LABEL}
            </Button>
            {renderCopyPromptPackButton("outline")}
          </>
        )}

        {(errorInfo.kind === "timeout" ||
          errorInfo.kind === "aborted" ||
          errorInfo.kind === "bad_request") && (
          <>
            <Button
              variant="primary"
              leftIcon={<RefreshIcon className="h-4 w-4" />}
              onClick={onRetry}
            >
              {ERROR_CARD.RETRY_LABEL}
            </Button>
            {errorInfo.kind === "timeout" && !isAlreadyFallback && (
              <Button variant="outline" onClick={onTryFallbackModel}>
                {ERROR_CARD.formatTryFallbackModel(providerConfig.fallbackLabel)}
              </Button>
            )}
            {renderCopyPromptPackButton("outline")}
          </>
        )}
      </div>

      {clipboardFailed && canCopyPromptPack && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-xs text-text-2">
          <span>{ERROR_CARD.CLIPBOARD_FALLBACK_NOTICE}</span>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<DownloadIcon className="h-3.5 w-3.5" />}
            onClick={handleDownloadPromptPack}
          >
            {ERROR_CARD.DOWNLOAD_PROMPT_PACK_LABEL}
          </Button>
        </div>
      )}

      {showProviderPicker && (
        <div className="space-y-3 rounded-md border border-line bg-surface-2 p-4">
          <p className="text-sm font-medium text-text-1">
            {ERROR_CARD.SWITCH_PROVIDER_HEADING}
          </p>
          <div className="flex flex-wrap gap-2">
            {otherProviders.map((candidate) => {
              const cfg = AI_PROVIDER_MODELS[candidate];
              const isSelected = candidate === selectedSwitchProvider;
              return (
                <Button
                  key={candidate}
                  variant={isSelected ? "primary" : "outline"}
                  size="sm"
                  onClick={() => setSelectedSwitchProvider(candidate)}
                >
                  {cfg.name}
                </Button>
              );
            })}
          </div>
          <p className="text-xs text-text-2">
            {ERROR_CARD.formatDataSharingNotice(selectedSwitchConfig.name)}
          </p>
          {selectedSwitchHasStoredKey ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onSwitchProvider(selectedSwitchProvider)}
            >
              {ERROR_CARD.SWITCH_PROVIDER_USE_KEY_LABEL}
            </Button>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                type="password"
                size="md"
                isMonospace
                value={switchApiKey}
                onChange={(event) => setSwitchApiKey(event.target.value)}
                placeholder={ERROR_CARD.SWITCH_PROVIDER_KEY_PLACEHOLDER}
                aria-label={`${selectedSwitchConfig.name} API key`}
                autoComplete="off"
                spellCheck={false}
              />
              <Button
                variant="primary"
                size="md"
                disabled={switchApiKey.trim().length === 0}
                onClick={() =>
                  onSwitchProvider(selectedSwitchProvider, switchApiKey)
                }
              >
                {ERROR_CARD.SWITCH_PROVIDER_SUBMIT_LABEL}
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="pt-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBackToKey}
          className="px-0 text-xs text-text-3 hover:text-text-1"
        >
          {ERROR_CARD.BACK_TO_KEY_LABEL}
        </Button>
      </div>
    </div>
  );
}
