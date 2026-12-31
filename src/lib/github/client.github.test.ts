import { afterEach, describe, expect, it, vi } from "vitest";
import { PaliwanagLibError } from "@/lib/types/byok.types";
import { parseGitHubRepoUrl, scanGitHubRepo } from "./client.github";

const toBase64 = (value: string): string =>
  Buffer.from(value, "utf-8").toString("base64");

describe("client.github", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("parses valid GitHub URLs and rejects invalid URLs with INVALID_URL", () => {
    expect(parseGitHubRepoUrl("https://github.com/sample-dev/task-queue.git")).toEqual({
      owner: "sample-dev",
      name: "task-queue",
      url: "https://github.com/sample-dev/task-queue",
    });

    expect(() => parseGitHubRepoUrl("https://gitlab.com/a/b")).toThrow(
      PaliwanagLibError,
    );
    try {
      parseGitHubRepoUrl("not-a-repo");
    } catch (error) {
      expect(error).toBeInstanceOf(PaliwanagLibError);
      expect((error as PaliwanagLibError).code).toBe("INVALID_URL");
    }
  });

  it("scans a live repo, filters noise, fetches file content, and forwards optional Bearer token", async () => {
    const capturedHeaders: Array<HeadersInit | undefined> = [];

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        capturedHeaders.push(init?.headers);
        const url = String(input);

        if (url.endsWith("/repos/sample-dev/task-queue")) {
          return new Response(
            JSON.stringify({
              name: "task-queue",
              owner: { login: "sample-dev" },
              html_url: "https://github.com/sample-dev/task-queue",
              private: true,
              default_branch: "main",
            }),
            { status: 200 },
          );
        }

        if (url.includes("/git/trees/main")) {
          return new Response(
            JSON.stringify({
              sha: "abc1234567890",
              tree: [
                { path: "node_modules/pkg/index.js", size: 5000, type: "blob" },
                { path: "README.md", size: 120, type: "blob" },
                { path: "src/queue/worker.ts", size: 200, type: "blob" },
              ],
              truncated: false,
            }),
            { status: 200 },
          );
        }

        if (url.includes("/contents/README.md")) {
          return new Response(
            JSON.stringify({
              encoding: "base64",
              content: toBase64("# Task Queue"),
            }),
            { status: 200 },
          );
        }

        return new Response(
          JSON.stringify({
            encoding: "base64",
            content: toBase64("export const worker = true;"),
          }),
          { status: 200 },
        );
      });

    const scanned = await scanGitHubRepo({
      url: "https://github.com/sample-dev/task-queue",
      token: "ghp_live_token",
    });

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(capturedHeaders[0]).toMatchObject({
      Authorization: "Bearer ghp_live_token",
    });
    expect(scanned.source).toBe("live");
    expect(scanned.isPrivate).toBe(true);
    expect(scanned.commitSha).toBe("abc1234567890");
    expect(scanned.highSignalFiles.map((f) => f.path)).toEqual([
      "src/queue/worker.ts",
      "README.md",
    ]);
    expect(scanned.highSignalFiles[0].content).toBe("export const worker = true;");
    expect(scanned.excludedNoise[0]).toMatchObject({
      category: "dependencies",
      count: 1,
    });
  });

  it("maps 404 and 403/429 rate-limit responses to typed LibErrors", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, { status: 404 }),
    );

    await expect(
      scanGitHubRepo({ url: "https://github.com/owner/private-repo" }),
    ).rejects.toMatchObject({
      code: "REPO_NOT_FOUND",
      retryable: false,
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, {
        status: 403,
        headers: { "x-ratelimit-remaining": "0" },
      }),
    );

    await expect(
      scanGitHubRepo({ url: "https://github.com/owner/public-repo" }),
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
      retryable: true,
    });
  });

  it("maps aborted requests to ABORTED error", async () => {
    const abortError = new Error("Aborted");
    abortError.name = "AbortError";
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(abortError);

    const controller = new AbortController();
    await expect(
      scanGitHubRepo({
        url: "https://github.com/owner/repo",
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({
      code: "ABORTED",
      retryable: true,
    });
  });

  it("maps 409 empty repository, 401 unauthorized, and rate-limit reset time cleanly", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            name: "empty",
            owner: { login: "owner" },
            html_url: "https://github.com/owner/empty",
            private: false,
            default_branch: "main",
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 409 }));

    await expect(
      scanGitHubRepo({ url: "https://github.com/owner/empty" }),
    ).rejects.toMatchObject({
      code: "EMPTY_REPO",
      retryable: false,
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, { status: 401 }),
    );
    await expect(
      scanGitHubRepo({ url: "https://github.com/owner/priv", token: "bad" }),
    ).rejects.toMatchObject({
      code: "PRIVATE_REPO_UNAUTHORIZED",
      retryable: false,
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, {
        status: 429,
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": "1767225600",
        },
      }),
    );
    await expect(
      scanGitHubRepo({ url: "https://github.com/owner/rate" }),
    ).rejects.toThrow(/Resets around/i);

    // Secondary rate limit: 403 with retry-after header and remaining > 0
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, {
        status: 403,
        headers: {
          "x-ratelimit-remaining": "42",
          "retry-after": "120",
        },
      }),
    );
    await expect(
      scanGitHubRepo({ url: "https://github.com/owner/secondary-rate" }),
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
      retryable: true,
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, {
        status: 429,
        headers: { "retry-after": "30" },
      }),
    );
    await expect(
      scanGitHubRepo({ url: "https://github.com/owner/short-retry" }),
    ).rejects.toThrow(/Wait about 30 seconds/i);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, { status: 403 }),
    );
    await expect(
      scanGitHubRepo({ url: "https://github.com/owner/forbidden" }),
    ).rejects.toMatchObject({
      code: "PRIVATE_REPO_UNAUTHORIZED",
      retryable: false,
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, { status: 500 }),
    );
    await expect(
      scanGitHubRepo({ url: "https://github.com/owner/server-err" }),
    ).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      retryable: true,
    });

    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      new TypeError("Failed to fetch"),
    );
    await expect(
      scanGitHubRepo({ url: "https://github.com/owner/offline" }),
    ).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      retryable: true,
    });
  });
});
