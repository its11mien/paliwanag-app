import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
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

  it("maps 401 and 429 provider responses cleanly", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 429 }));

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "openai",
        apiKey: "bad-key",
      }),
    ).rejects.toMatchObject({ code: "INVALID_API_KEY", retryable: false });

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "gemini",
        apiKey: "rate-limited-key",
      }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED", retryable: true });
  });

  it("surfaces provider HTTP 404 error.message safely while redacting the API key", async () => {
    const secretKey = "AQ.secret-test-key-123";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            message: `models/gemini-3.5-flash-lite is not found for key ${secretKey}`,
          },
        }),
        { status: 404 },
      ),
    );

    await expect(
      generateInterviewNotes({
        repo: DEMO_REPO,
        provider: "gemini",
        apiKey: secretKey,
      }),
    ).rejects.toThrow(
      /gemini API returned HTTP 404: models\/gemini-3\.5-flash-lite is not found for key \[redacted\]/,
    );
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
    });

    expect(notes.sections[0].items[0].tag).toBe("inferred");
    expect(notes.sections[0].items[0].fileRef).toBeUndefined();
  });
});
