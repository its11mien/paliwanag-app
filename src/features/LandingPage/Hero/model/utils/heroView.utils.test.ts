import { describe, expect, it } from "vitest";
import { HERO_CONSTANTS } from "@/features/LandingPage/Hero/model/constants/heroView.constants";
import { validateGitHubRepoUrl } from "./heroView.utils";

describe("validateGitHubRepoUrl", () => {
  it.each([
    {
      name: "standard https GitHub URL",
      input: "https://github.com/sample-dev/task-queue",
      owner: "sample-dev",
      repo: "task-queue",
    },
    {
      name: "URL with trailing slash and whitespace",
      input: "  https://github.com/its11mien/paliwanag-app/  ",
      owner: "its11mien",
      repo: "paliwanag-app",
    },
    {
      name: "URL with .git suffix and www host",
      input: "https://www.github.com/vercel/next.js.git",
      owner: "vercel",
      repo: "next.js",
    },
    {
      name: "schemeless github.com URL",
      input: "github.com/facebook/react",
      owner: "facebook",
      repo: "react",
    },
  ])("accepts and normalizes $name", ({ input, owner, repo }) => {
    const result = validateGitHubRepoUrl(input);

    expect(result).toEqual({
      isValid: true,
      parsed: {
        owner,
        repo,
        normalizedUrl: `https://github.com/${owner}/${repo}`,
      },
    });
  });

  it.each([
    { name: "empty string", input: "" },
    { name: "whitespace only", input: "   " },
  ])("returns empty error for $name", ({ input }) => {
    expect(validateGitHubRepoUrl(input)).toEqual({
      isValid: false,
      error: HERO_CONSTANTS.VALIDATION.EMPTY_URL_ERROR,
    });
  });

  it.each([
    { name: "non-GitHub host", input: "https://gitlab.com/owner/repo" },
    { name: "lookalike host", input: "https://evil-github.com/owner/repo" },
    { name: "missing repository segment", input: "https://github.com/only-owner" },
    { name: "extra path segments", input: "https://github.com/owner/repo/issues/1" },
    { name: "invalid owner leading hyphen", input: "https://github.com/-bad/repo" },
    { name: "invalid protocol", input: "ftp://github.com/owner/repo" },
    { name: "plain text", input: "not a url" },
  ])("rejects $name", ({ input }) => {
    expect(validateGitHubRepoUrl(input)).toEqual({
      isValid: false,
      error: HERO_CONSTANTS.VALIDATION.INVALID_URL_ERROR,
    });
  });
});
