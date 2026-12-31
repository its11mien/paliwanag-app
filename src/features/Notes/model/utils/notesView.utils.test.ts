import { describe, expect, it } from "vitest";
import {
  buildOverviewPillars,
  buildStackEntries,
  buildTradeOffBreakdown,
  findNoteSection,
  getEvidenceBadgeMeta,
  stripStepNumberPrefix,
} from "@/features/Notes/model/utils/notesView.utils";
import { DEMO_NOTES } from "@/lib/demo/note.demo";

describe("notesView.utils", () => {
  it("maps confidence tags to evidence badge metadata", () => {
    expect(getEvidenceBadgeMeta("found_in_code")).toEqual({
      label: "Found in code",
      tone: "success",
    });
    expect(getEvidenceBadgeMeta("inferred")).toEqual({
      label: "Inferred - check this",
      tone: "warning",
    });
  });

  it("finds sections by key", () => {
    expect(findNoteSection(DEMO_NOTES, "overview")?.title).toBe(
      "What — Project Overview",
    );
    expect(findNoteSection(DEMO_NOTES, "trade_offs")?.title).toBe(
      "Why — Key Trade-Offs & Decisions",
    );
  });

  it("builds WHAT, HOW, and WHY overview pillars and hides missing or duplicate WHY rows", () => {
    const overview = findNoteSection(DEMO_NOTES, "overview");
    const pillars = buildOverviewPillars(overview);

    expect(pillars).toHaveLength(3);
    expect(pillars.map((p) => p.tag)).toEqual(["WHAT", "HOW", "WHY"]);
    expect(pillars[0].title).toBe(overview?.items[0].title);

    expect(buildOverviewPillars(undefined)).toHaveLength(0);

    if (overview) {
      const duplicateWhySection = {
        ...overview,
        items: [overview.items[0], overview.items[1], overview.items[0]],
      };
      const filtered = buildOverviewPillars(duplicateWhySection);
      expect(filtered.map((p) => p.tag)).toEqual(["WHAT", "HOW"]);
    }
  });

  it("infers stack roles cleanly for demo and custom items", () => {
    const stack = findNoteSection(DEMO_NOTES, "stack");
    const entries = buildStackEntries(stack);

    expect(entries.length).toBeGreaterThan(0);
    expect(entries.some((entry) => entry.role === "storage and queue")).toBe(
      true,
    );
    expect(entries.some((entry) => entry.role === "API")).toBe(true);

    const extra = buildStackEntries({
      key: "stack",
      title: "Stack",
      summary: "Custom stack",
      items: [
        {
          title: "TypeScript & Zod",
          detail: "Strict runtime schema validation",
          tag: "found_in_code",
        },
        {
          title: "Next.js & React",
          detail: "App Router frontend UI",
          tag: "found_in_code",
        },
        {
          title: "Vitest",
          detail: "Unit test runner",
          tag: "found_in_code",
        },
        {
          title: "Node.js 22",
          detail: "Server execution environment",
          tag: "found_in_code",
        },
      ],
    });
    expect(extra.map((entry) => entry.role)).toEqual([
      "types",
      "frontend",
      "testing",
      "runtime",
    ]);
  });

  it("strips leading step number prefixes", () => {
    expect(stripStepNumberPrefix("1. Producer enqueues job")).toBe(
      "Producer enqueues job",
    );
    expect(stripStepNumberPrefix("Worker executes handler")).toBe(
      "Worker executes handler",
    );
  });

  it("splits trade-off details into What, How, and Why", () => {
    const breakdown = buildTradeOffBreakdown(
      {
        title: "PostgreSQL as the job queue",
        detail:
          "Workers lock rows with SKIP LOCKED. Keeps ops simple without Redis.",
        tag: "found_in_code",
        fileRef: "src/queue/worker.ts",
      },
      "Fallback summary",
    );

    expect(breakdown).toEqual({
      what: "PostgreSQL as the job queue",
      how: "Workers lock rows with SKIP LOCKED.",
      why: "Keeps ops simple without Redis.",
    });

    const singleSentence = buildTradeOffBreakdown(
      {
        title: "Single sentence decision",
        detail: "Uses one database connection pool.",
        tag: "inferred",
      },
      "Section summary fallback",
    );
    expect(singleSentence.why).toBe("");

    const explicitCost = buildTradeOffBreakdown(
      {
        title: "Postgres queue",
        detail: "Transactional writes.",
        whatYouGiveUp: "Sub-millisecond Redis latency.",
        tag: "found_in_code",
      },
      "Section summary fallback",
    );
    expect(explicitCost.why).toBe("Sub-millisecond Redis latency.");
  });
});
