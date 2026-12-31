import type { ScannedRepo } from "@/lib/types/repo.types";

export type AiProvider = "openai" | "anthropic" | "gemini";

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
}

export class PaliwanagLibError extends Error implements LibError {
  readonly code: LibErrorCode;
  readonly retryable: boolean;

  constructor({ code, message, retryable }: LibError) {
    super(message);
    this.name = "PaliwanagLibError";
    this.code = code;
    this.retryable = retryable;
  }
}

export const createLibError = (error: LibError): PaliwanagLibError =>
  new PaliwanagLibError(error);
