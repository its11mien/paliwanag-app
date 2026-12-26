export interface ParsedGitHubRepo {
  readonly owner: string;
  readonly repo: string;
  readonly normalizedUrl: string;
}

export type GitHubUrlValidationResult =
  | { readonly isValid: true; readonly parsed: ParsedGitHubRepo }
  | { readonly isValid: false; readonly error: string };

export interface HeroSubmitPayload {
  readonly repo: ParsedGitHubRepo;
  readonly token: string | null;
}
