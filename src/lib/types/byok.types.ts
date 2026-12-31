import type { ScannedRepo } from "@/lib/types/repo.types";

export type AiProvider = "openai" | "anthropic" | "gemini";

export type AiErrorKind =
  | "busy"
  | "rate_limit_temp"
  | "quota_billing"
  | "auth"
  | "network"
  | "bad_request"
  | "timeout"
  | "aborted";

export interface StoredKeyConfig {
  readonly provider: AiProvider;
  readonly apiKey: string;
}

export interface GenerationRequest {
  readonly repo: ScannedRepo;
  readonly provider: AiProvider;
  readonly apiKey: string;
  readonly signal?: AbortSignal;
  readonly modelOverride?: string;
  readonly bypassCache?: boolean;
  readonly onAttempt?: (attempt: number, maxAttempts: number) => void;
  readonly sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
}

export type LibErrorCode =
  | "INVALID_URL"
  | "REPO_NOT_FOUND"
  | "EMPTY_REPO"
  | "PRIVATE_REPO_UNAUTHORIZED"
  | "RATE_LIMITED"
  | "NETWORK_ERROR"
  | "ABORTED"
  | "INVALID_API_KEY"
  | "AI_PROVIDER_ERROR"
  | "INVALID_AI_RESPONSE"
  | "CLIPBOARD_UNAVAILABLE"
  | "EXPORT_FAILED";

export interface LibError {
  readonly code: LibErrorCode;
  readonly message: string;
  readonly retryable: boolean;
  readonly errorKind?: AiErrorKind;
  readonly status?: number;
  readonly retryAfterMs?: number;
  readonly provider?: AiProvider;
  readonly model?: string;
}

export class PaliwanagLibError extends Error implements LibError {
  readonly code: LibErrorCode;
  readonly retryable: boolean;
  readonly errorKind?: AiErrorKind;
  readonly status?: number;
  readonly retryAfterMs?: number;
  readonly provider?: AiProvider;
  readonly model?: string;

  constructor({
    code,
    message,
    retryable,
    errorKind,
    status,
    retryAfterMs,
    provider,
    model,
  }: LibError) {
    super(message);
    this.name = "PaliwanagLibError";
    this.code = code;
    this.retryable = retryable;
    this.errorKind = errorKind;
    this.status = status;
    this.retryAfterMs = retryAfterMs;
    this.provider = provider;
    this.model = model;
  }
}

export const createLibError = (error: LibError): PaliwanagLibError =>
  new PaliwanagLibError(error);
