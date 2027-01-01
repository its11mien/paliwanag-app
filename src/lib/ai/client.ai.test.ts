import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { clearNotesCache } from "./cache.ai";
import {
  generateInterviewNotes,
  parseAndValidateNotesJson,
} from "./client.ai";

const validPayloadJson = JSON.stringify({
  sections: DEMO_NOTES.sections,
  qas: DEMO_NOTES.qas,
});

describe("client.ai", () => {
  afterEach(() => {
    clearNotesCache();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("parses fenced JSON responses and validates all required sections and Q&As", () => {
    const fenced = `\`\`\`json\n${validPayloadJson}\n\`\`\``;
    const notes = parseAndValidateNotesJson(fenced, DEMO_REPO, "openai");

    expect(notes.repoFullName).toBe("sample-dev/task-queue");
    expect(notes.provider).toBe("openai");
    expect(notes.sections).toHaveLength(4);
    expect(notes.qas).toHaveLength(10);
  });

  it("rejects malformed or incomplete JSON payloads", () => {
    expect(() =>
      parseAndValidateNotesJson("{invalid", DEMO_REPO, "gemini"),
    ).toThrow(/malformed JSON/i);

    expect(() =>
      parseAndValidateNotesJson(
        JSON.stringify({ sections: [], qas: [] }),
        DEMO_REPO,
        "anthropic",
      ),
    ).toThrow(/required note sections/i);
  });

  it("supports OpenAI, Anthropic, and Gemini synthesis endpoints and rejects empty keys", async () => {
    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "openai",
        apiKey: "   ",
      }),
    ).rejects.toMatchObject({ code: "INVALID_API_KEY", retryable: false });

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: validPayloadJson } }],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            content: [{ type: "text", text: validPayloadJson }],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              { content: { parts: [{ text: validPayloadJson }] } },
            ],
          }),
          { status: 200 },
        ),
      );

    const openaiNotes = await generateInterviewNotes({
      repo: DEMO_REPO,
      provider: "openai",
      apiKey: "sk-test",
    });
    expect(openaiNotes.provider).toBe("openai");

    const anthropicNotes = await generateInterviewNotes({
      repo: DEMO_REPO,
      provider: "anthropic",
      apiKey: "sk-ant-test",
    });
    expect(anthropicNotes.provider).toBe("anthropic");

    const geminiNotes = await generateInterviewNotes({
      repo: DEMO_REPO,
      provider: "gemini",
      apiKey: "AIza-test",
    });
    expect(geminiNotes.provider).toBe("gemini");
  });

  it("maps 401 without retrying and retries temporary 429 up to 3 attempts", async () => {
    const noSleep = vi.fn(async () => {});
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        new Response(null, { status: 429, headers: { "retry-after": "2" } }),
      )
      .mockResolvedValueOnce(
        new Response(null, { status: 429, headers: { "retry-after-ms": "1500" } }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 429 }));

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "openai",
        apiKey: "bad-key",
        sleep: noSleep,
      }),
    ).rejects.toMatchObject({
      code: "INVALID_API_KEY",
      errorKind: "auth",
      retryable: false,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const attempts: number[] = [];
    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "gemini",
        apiKey: "rate-limited-key",
        onAttempt: (attempt) => attempts.push(attempt),
        sleep: noSleep,
      }),
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
      errorKind: "rate_limit_temp",
      retryable: true,
    });
    expect(attempts).toEqual([1, 2, 3]);
    expect(noSleep).toHaveBeenCalledWith(2000, undefined);
    expect(noSleep).toHaveBeenCalledWith(1500, undefined);
  });

  it("stops immediately on 429 with Retry-After > 30s and never retries 429 quota/billing errors", async () => {
    const noSleep = vi.fn(async () => {});
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response("Too many requests", {
          status: 429,
          headers: { "retry-after": "45" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { message: "You exceeded your current quota (insufficient_quota)." },
          }),
          { status: 429 },
        ),
      );

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "openai",
        apiKey: "dummy-openai-key",
        sleep: noSleep,
      }),
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
      errorKind: "rate_limit_temp",
      retryAfterMs: 45_000,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(noSleep).not.toHaveBeenCalled();

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "openai",
        apiKey: "dummy-openai-key",
        sleep: noSleep,
      }),
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
      errorKind: "quota_billing",
      retryable: false,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(noSleep).not.toHaveBeenCalled();
  });

  it("surfaces provider HTTP 404 error.message safely while redacting the API key and does not retry", async () => {
    const mockKey = "dummy-test-key";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            message: `models/gemini-3.8-flash is not found for key ${mockKey}`,
          },
        }),
        { status: 404 },
      ),
    );

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "gemini",
        apiKey: mockKey,
      }),
    ).rejects.toThrow(
      /gemini API returned HTTP 404: models\/gemini-3\.8-flash is not found for key \[redacted\]/,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries 503/529 up to 3 attempts, retries TypeError once, and never retries 402, AbortError, or TimeoutError", async () => {
    const noSleep = vi.fn(async () => {});
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("Billing exhausted", { status: 402 }))
      .mockResolvedValueOnce(new Response("Overloaded", { status: 529 }))
      .mockResolvedValueOnce(new Response("Service unavailable", { status: 503 }))
      .mockResolvedValueOnce(new Response("Overloaded again", { status: 529 }));

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "openai",
        apiKey: "dummy-openai-key",
        sleep: noSleep,
      }),
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
      errorKind: "quota_billing",
      retryable: false,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "anthropic",
        apiKey: "dummy-anthropic-key",
        sleep: noSleep,
      }),
    ).rejects.toMatchObject({
      code: "AI_PROVIDER_ERROR",
      errorKind: "busy",
      status: 529,
      retryable: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);

    const abortErr = new Error("Aborted");
    abortErr.name = "AbortError";
    fetchMock.mockRejectedValueOnce(abortErr);

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "gemini",
        apiKey: "dummy-gemini-key",
        sleep: noSleep,
      }),
    ).rejects.toMatchObject({
      code: "ABORTED",
      errorKind: "aborted",
      retryable: false,
    });
    expect(fetchMock).toHaveBeenCalledTimes(5);

    const timeoutErr = new Error("Timed out");
    timeoutErr.name = "TimeoutError";
    fetchMock.mockRejectedValueOnce(timeoutErr);

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "gemini",
        apiKey: "dummy-gemini-key",
        sleep: noSleep,
      }),
    ).rejects.toMatchObject({
      code: "AI_PROVIDER_ERROR",
      errorKind: "timeout",
      retryable: false,
    });
    expect(fetchMock).toHaveBeenCalledTimes(6);

    // Network TypeError retries once (2 total attempts)
    fetchMock
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "openai",
        apiKey: "dummy-openai-key",
        sleep: noSleep,
      }),
    ).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      errorKind: "network",
      retryable: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(8);
  });

  it("sends required browser headers for Anthropic, Gemini (header only, never ?key=), and OpenAI", async () => {
    const capturedCalls: Array<{ url: string; headers: Record<string, string> }> = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      capturedCalls.push({
        url,
        headers: (init?.headers ?? {}) as Record<string, string>,
      });
      if (url.includes("anthropic")) {
        return new Response(
          JSON.stringify({ content: [{ type: "text", text: validPayloadJson }] }),
          { status: 200 },
        );
      }
      if (url.includes("googleapis")) {
        return new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: validPayloadJson }] } }],
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: validPayloadJson } }],
        }),
        { status: 200 },
      );
    });

    await generateInterviewNotes({
      repo: DEMO_REPO,
      provider: "anthropic",
      apiKey: "dummy-ant",
      bypassCache: true,
    });
    await generateInterviewNotes({
      repo: DEMO_REPO,
      provider: "gemini",
      apiKey: "dummy-gem",
      bypassCache: true,
    });
    await generateInterviewNotes({
      repo: DEMO_REPO,
      provider: "openai",
      apiKey: "dummy-oai",
      bypassCache: true,
    });

    expect(capturedCalls[0].headers).toMatchObject({
      "x-api-key": "dummy-ant",
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    });
    expect(capturedCalls[1].url).not.toContain("?key=");
    expect(capturedCalls[1].headers).toMatchObject({
      "x-goog-api-key": "dummy-gem",
    });
    expect(capturedCalls[2].headers).toMatchObject({
      Authorization: "Bearer dummy-oai",
    });
  });

  it("retries once on malformed JSON and salvages partial sections if retry is still incomplete", async () => {
    const partialPayload = JSON.stringify({
      tldr: { oneLiner: "Short summary", pitch30s: "30s pitch" },
      sections: [DEMO_NOTES.sections[0]],
      qas: [DEMO_NOTES.qas[0]],
    });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "{not-valid-json" } }],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: partialPayload } }],
          }),
          { status: 200 },
        ),
      );

    const notes = await generateInterviewNotes({
      repo: DEMO_REPO,
      provider: "openai",
      apiKey: "sk-retry-test",
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(notes.sections).toHaveLength(1);
    expect(notes.partialNote).toMatch(/Partial generation/i);
    expect(notes.tldr?.oneLiner).toBe("Short summary");
  });

  it("downgrades fabricated found_in_code claims during generation via evidence validation", async () => {
    const fabricatedPayload = JSON.stringify({
      sections: DEMO_NOTES.sections.map((section, idx) =>
        idx === 0
          ? {
              ...section,
              items: [
                {
                  title: "Fake claim",
                  detail: "Points to nonexistent file",
                  fileRef: "src/nonexistent.ts",
                  tag: "found_in_code",
                },
              ],
            }
          : section,
      ),
      qas: DEMO_NOTES.qas,
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: fabricatedPayload } }],
        }),
        { status: 200 },
      ),
    );

    const notes = await generateInterviewNotes({
      repo: DEMO_REPO,
      provider: "openai",
      apiKey: "sk-evidence-test",
      sleep: async () => {},
    });

    expect(notes.sections[0].items[0].tag).toBe("inferred");
    expect(notes.sections[0].items[0].fileRef).toBeUndefined();
  });

  it("parses compact dataFlow accepting numeric f, stringified f, file-path strings, and keeps nodes with missing f without collapsing", () => {
    const compactPayload = JSON.stringify({
      sections: [
        DEMO_NOTES.sections[0],
        DEMO_NOTES.sections[1],
        {
          key: "data_flow",
          title: "How — Core Data Flow",
          summary: "Compact flow",
          items: DEMO_NOTES.sections[2].items,
          dataFlow: {
            lanes: ["Intake", "Processing", "External"],
            nodes: [
              { id: "n1", l: "0", k: "actor", t: "User", d: "Submits job" },
              { id: "n2", l: "Processing", k: "logic", t: "Enqueue API", f: "2", d: "Validates request" },
              { id: "n3", l: 1, k: "logic", t: "Worker", f: 3 },
              { id: "n4", l: 1, k: "logic", t: "Retry Policy", f: "retryPolicy.ts", d: "Computes backoff" },
              { id: "n5", l: 2, k: "logic", t: "Secret Redaction", f: 99, d: "Out of bounds index stays as inferred" },
              { id: "n-no-title", l: 0, k: "logic", t: "   ", d: "Dropped because no title" },
              { id: "n-orphan", l: 0, k: "external", t: "Orphan", d: "No edges" },
            ],
            edges: [
              { a: "n1", b: "n2", v: "submits job", type: "main", q: "POST /jobs" },
              { a: "n2", b: "n3", v: "claims job", type: "main", q: "FOR UPDATE SKIP LOCKED" },
              { a: "n3", b: "n4", v: "retries on fail", type: "branch", q: "nonexistent_symbol()" },
              { a: "n4", b: "n5", v: "sanitizes output", type: "main", q: "redact" },
            ],
          },
        },
        DEMO_NOTES.sections[3],
      ],
      qas: DEMO_NOTES.qas,
    });

    const parsed = parseAndValidateNotesJson(compactPayload, DEMO_REPO, "gemini");
    const df = parsed.sections.find((s) => s.key === "data_flow")?.dataFlow;
    expect(df?.lanes).toEqual(["Intake", "Processing", "External"]);
    // All 5 connected nodes kept; orphan dropped only because >= 4 connected nodes exist
    expect(df?.nodes.map((n) => n.id)).toEqual(["n1", "n2", "n3", "n4", "n5"]);
    expect(df?.nodes[1].fileRef).toBe(DEMO_REPO.highSignalFiles[2].path);
    expect(df?.nodes[2].fileRef).toBe(DEMO_REPO.highSignalFiles[3].path);
    expect(df?.nodes[3].fileRef).toBe("src/queue/retryPolicy.ts");
    expect(df?.nodes[4].tag).toBe("inferred");
    expect(df?.edges).toHaveLength(4);
    expect(df?.edges[0].edgeType).toBe("main");
    expect(df?.edges[2].edgeType).toBe("branch");
  });

  it("keeps disconnected nodes when fewer than 4 connected nodes exist so sparse graphs do not collapse", () => {
    const sparsePayload = JSON.stringify({
      sections: [
        DEMO_NOTES.sections[0],
        DEMO_NOTES.sections[1],
        {
          key: "data_flow",
          title: "How — Core Data Flow",
          summary: "Small flow",
          items: DEMO_NOTES.sections[2].items,
          dataFlow: {
            lanes: ["Intake", "Processing"],
            nodes: [
              { id: "n1", l: 0, k: "ui", t: "Form", f: 0, d: "Collects URL" },
              { id: "n2", l: 1, k: "logic", t: "Scanner", f: 1, d: "Scans repo" },
              { id: "n3", l: 1, k: "logic", t: "Secret Redaction", d: "Redacts keys" },
            ],
            edges: [
              { a: "n1", b: "n2", v: "triggers scan", type: "main", q: "scan" },
            ],
          },
        },
        DEMO_NOTES.sections[3],
      ],
      qas: DEMO_NOTES.qas,
    });

    const parsed = parseAndValidateNotesJson(sparsePayload, DEMO_REPO, "gemini");
    const df = parsed.sections.find((s) => s.key === "data_flow")?.dataFlow;
    expect(df?.nodes.map((n) => n.id)).toEqual(["n1", "n2", "n3"]);
  });
});
