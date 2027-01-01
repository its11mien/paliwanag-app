export const LOADING_THRESHOLDS = {
  NUDGE_SECONDS: 20,
  FALLBACK_SECONDS: 45,
  HARD_TIMEOUT_SECONDS: 90,
  RETRY_BACKOFF_MS: [1_000, 3_000] as const,
} as const;

export const LOADING_OVERLAY_COPY = {
  DEFAULT_TITLE: "Generating interview notes",
  DEFAULT_HINT: "Usually takes 10 to 30 seconds.",
  CANCEL_LABEL: "Cancel",
  KEEP_WAITING_LABEL: "Keep waiting",
  COPY_PROMPT_PACK_LABEL: "Copy prompt pack",
  TRY_AGAIN_LABEL: "Try again",
  NUDGE_EYEBROW: "TAKING LONGER THAN USUAL",
  NUDGE_BODY: "Large repos and busy providers can take up to a minute.",
  FALLBACK_BODY: (providerLabel: string): string =>
    `Still waiting on ${providerLabel}. You can copy the prompt pack and paste it into any chat app, or try again.`,
  COPIED_TOKENS_LABEL: (tokens: number): string => {
    const approxK = Math.max(1, Math.round(tokens / 1000));
    return `Copied · about ${approxK}k tokens`;
  },
} as const;

export const formatElapsedClock = (totalSeconds: number): string => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
};
