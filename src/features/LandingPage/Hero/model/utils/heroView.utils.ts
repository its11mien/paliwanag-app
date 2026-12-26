import { HERO_CONSTANTS } from "@/features/LandingPage/Hero/model/constants/heroView.constants";
import type { GitHubUrlValidationResult } from "@/features/LandingPage/Hero/model/types/heroView.types";

const ALLOWED_HOSTS = new Set(["github.com", "www.github.com"]);
const OWNER_SEGMENT_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const REPO_SEGMENT_PATTERN = /^[A-Za-z0-9_.-]+$/;

const normalizeCandidateUrl = (raw: string): string =>
  /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

export const validateGitHubRepoUrl = (
  rawInput: string,
): GitHubUrlValidationResult => {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      isValid: false,
      error: HERO_CONSTANTS.VALIDATION.EMPTY_URL_ERROR,
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(normalizeCandidateUrl(trimmed));
  } catch {
    return {
      isValid: false,
      error: HERO_CONSTANTS.VALIDATION.INVALID_URL_ERROR,
    };
  }

  if (
    (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") ||
    !ALLOWED_HOSTS.has(parsedUrl.hostname.toLowerCase())
  ) {
    return {
      isValid: false,
      error: HERO_CONSTANTS.VALIDATION.INVALID_URL_ERROR,
    };
  }

  const segments = parsedUrl.pathname
    .replace(/\/+$/, "")
    .split("/")
    .filter(Boolean);

  if (segments.length !== 2) {
    return {
      isValid: false,
      error: HERO_CONSTANTS.VALIDATION.INVALID_URL_ERROR,
    };
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, "");

  if (
    !OWNER_SEGMENT_PATTERN.test(owner) ||
    !REPO_SEGMENT_PATTERN.test(repo) ||
    repo === "." ||
    repo === ".."
  ) {
    return {
      isValid: false,
      error: HERO_CONSTANTS.VALIDATION.INVALID_URL_ERROR,
    };
  }

  return {
    isValid: true,
    parsed: {
      owner,
      repo,
      normalizedUrl: `https://github.com/${owner}/${repo}`,
    },
  };
};
