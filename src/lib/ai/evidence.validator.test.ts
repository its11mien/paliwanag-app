import { describe, expect, it } from "vitest";
import { validateNotesEvidence } from "@/lib/ai/evidence.validator";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import type { GeneratedNotes } from "@/lib/types/notes.types";

const buildBaseNotes = (): GeneratedNotes => ({
  repoFullName: "sample-dev/task-queue",
  generatedAt: "2026-12-28T00:00:00.000Z",
  provider: "openai",
  source: "live",
  sections: [
    {
      key: "overview",
      title: "Overview",
      summary: "Summary",
      items: [
        {
          title: "Verified claim with whitespace-normalized snippet",
          detail: "Uses FOR UPDATE SKIP LOCKED.",
          fileRef: "src/queue/worker.ts",
          tag: "found_in_code",
          evidence: {
            fileRef: "src/queue/worker.ts",
            snippet: "FOR UPDATE   SKIP LOCKED",
          },
        },
        {
          title: "Fabricated file path",
          detail: "Claims a file that was not fetched.",
          fileRef: "src/does-not-exist.ts",
          tag: "found_in_code",
          evidence: {
            fileRef: "src/does-not-exist.ts",
            snippet: "anything",
          },
        },
        {
          title: "Fabricated snippet in real file",
          detail: "Quotes code that is not in the file.",
          fileRef: "src/queue/worker.ts",
          tag: "found_in_code",
          evidence: {
            fileRef: "src/queue/worker.ts",
            snippet: "CREATE EXTENSION pg_cron;",
          },
        },
      ],
    },
    {
      key: "data_flow",
      title: "Data Flow",
      summary: "Flow",
      items: [
        {
          title: "Step 1",
          detail: "Enqueue",
          fileRef: "src/api/enqueue.ts",
          tag: "found_in_code",
        },
      ],
      dataFlow: {
        nodes: [
          {
            id: "n1",
            title: "Worker",
            summary: "Claims jobs",
            explanation: "Uses skip locked",
            interviewTakeaway: "Prevents double processing",
            fileRef: "src/queue/worker.ts",
            codeSnippet: "FOR UPDATE SKIP LOCKED",
            tag: "found_in_code",
          },
          {
            id: "n2",
            title: "Fake node",
            summary: "Hallucinated snippet",
            explanation: "Not in code",
            interviewTakeaway: "Should downgrade",
            fileRef: "src/queue/worker.ts",
            codeSnippet: "redis.brpop('jobs')",
            tag: "found_in_code",
          },
        ],
        edges: [{ id: "e1", source: "n1", target: "n2" }],
      },
    },
  ],
  qas: [
    {
      id: "qa-1",
      question: "Verified Q&A",
      answer: "Uses partial index.",
      fileRef: "db/schema.sql",
      tag: "found_in_code",
      evidence: {
        fileRef: "db/schema.sql",
        snippet: "WHERE status = 'pending'",
      },
    },
    {
      id: "qa-2",
      question: "Unverified Q&A",
      answer: "Cites missing file.",
      fileRef: "src/missing.ts",
      tag: "found_in_code",
    },
  ],
});

describe("validateNotesEvidence", () => {
  it("keeps verified found_in_code claims and downgrades unverified paths or snippets to inferred", () => {
    const validated = validateNotesEvidence(buildBaseNotes(), DEMO_REPO);

    const overviewItems = validated.sections[0].items;
    expect(overviewItems[0].tag).toBe("found_in_code");
    expect(overviewItems[0].evidence?.fileRef).toBe("src/queue/worker.ts");

    expect(overviewItems[1].tag).toBe("inferred");
    expect(overviewItems[1].fileRef).toBeUndefined();
    expect(overviewItems[1].evidence).toBeUndefined();

    expect(overviewItems[2].tag).toBe("inferred");
    expect(overviewItems[2].evidence).toBeUndefined();
    expect(overviewItems[2].fileRef).toBe("src/queue/worker.ts");

    const nodes = validated.sections[1].dataFlow?.nodes ?? [];
    expect(nodes[0].tag).toBe("found_in_code");
    expect(nodes[1].tag).toBe("inferred");

    expect(validated.qas[0].tag).toBe("found_in_code");
    expect(validated.qas[1].tag).toBe("inferred");
    expect(validated.qas[1].fileRef).toBeUndefined();
  });

  it("supports dual-pass validation (original OR transformed) and rejects cross-omission or cross-file quotes", () => {
    const transformedByPath = new Map<string, string>([
      [
        "src/queue/worker.ts",
        "const beforeOmission = 1;\n[... omitted ...]\nconst afterOmission = 2;",
      ],
    ]);

    const notes: GeneratedNotes = {
      repoFullName: "sample-dev/task-queue",
      generatedAt: "2026-12-28T00:00:00.000Z",
      provider: "openai",
      source: "live",
      sections: [
        {
          key: "overview",
          title: "Overview",
          summary: "Summary",
          items: [
            {
              title: "Matches original file content",
              detail: "Original quote",
              fileRef: "src/queue/worker.ts",
              tag: "found_in_code",
              evidence: {
                fileRef: "src/queue/worker.ts",
                snippet: "FOR UPDATE SKIP LOCKED",
              },
            },
            {
              title: "Matches transformed stripped content",
              detail: "Transformed quote",
              fileRef: "src/queue/worker.ts",
              tag: "found_in_code",
              evidence: {
                fileRef: "src/queue/worker.ts",
                snippet: "const afterOmission = 2;",
              },
            },
            {
              title: "Attempts to match across omission boundary",
              detail: "Cross-omission quote must fail",
              fileRef: "src/queue/worker.ts",
              tag: "found_in_code",
              evidence: {
                fileRef: "src/queue/worker.ts",
                snippet: "const beforeOmission = 1; const afterOmission = 2;",
              },
            },
            {
              title: "Attempts to match snippet from another file",
              detail: "Cross-file quote must fail",
              fileRef: "src/queue/worker.ts",
              tag: "found_in_code",
              evidence: {
                fileRef: "src/queue/worker.ts",
                snippet: "CREATE INDEX idx_jobs_pending_run_after",
              },
            },
          ],
        },
      ],
      qas: [],
    };

    const validated = validateNotesEvidence(notes, DEMO_REPO, transformedByPath);
    const items = validated.sections[0].items;
    expect(items[0].tag).toBe("found_in_code");
    expect(items[1].tag).toBe("found_in_code");
    expect(items[2].tag).toBe("inferred");
    expect(items[3].tag).toBe("inferred");
  });

  it("verifies compact dataFlow edge quotes and marks unverified edges as verified: false", () => {
    const notes: GeneratedNotes = {
      repoFullName: "sample-dev/task-queue",
      generatedAt: "2026-12-28T00:00:00.000Z",
      provider: "gemini",
      source: "live",
      sections: [
        {
          key: "data_flow",
          title: "Data Flow",
          summary: "Flow",
          items: [],
          dataFlow: {
            lanes: ["Intake", "Processing"],
            nodes: [
              {
                id: "n1",
                title: "User",
                kind: "actor",
                lane: "Intake",
                summary: "Starts flow",
                explanation: "Starts flow",
                interviewTakeaway: "",
              },
              {
                id: "n2",
                title: "Worker",
                kind: "logic",
                lane: "Processing",
                fileRef: "src/queue/worker.ts",
                summary: "Claims job",
                explanation: "Claims job",
                interviewTakeaway: "",
                tag: "found_in_code",
              },
            ],
            edges: [
              {
                id: "e1",
                source: "n1",
                target: "n2",
                label: "claims job",
                edgeType: "main",
                quote: "FOR UPDATE SKIP LOCKED",
              },
              {
                id: "e2",
                source: "n2",
                target: "n1",
                label: "hallucinated edge",
                edgeType: "branch",
                quote: "completelyFakeFunction()",
              },
            ],
          },
        },
      ],
      qas: [],
    };

    const validated = validateNotesEvidence(notes, DEMO_REPO);
    const edges = validated.sections[0].dataFlow?.edges ?? [];
    expect(edges[0].verified).toBe(true);
    expect(edges[1].verified).toBe(false);
  });
});
