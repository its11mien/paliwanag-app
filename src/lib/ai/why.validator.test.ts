import { describe, expect, it } from "vitest";
import type { NoteItem } from "@/lib/types/notes.types";
import {
  computeNormalizedTokenOverlap,
  isOverviewWhyValid,
} from "./why.validator";

const WHAT_ITEM: NoteItem = {
  title: "PostgreSQL-backed job queue",
  detail:
    "Stores queued, processing, and dead-lettered jobs inside a single relational jobs table.",
  tag: "found_in_code",
};

const OVERVIEW_SUMMARY =
  "A PostgreSQL-backed background job queue built in TypeScript that eliminates a separate message broker.";

describe("why.validator", () => {
  it("rejects empty or missing WHY items", () => {
    expect(isOverviewWhyValid(undefined, OVERVIEW_SUMMARY, WHAT_ITEM)).toBe(false);
    expect(
      isOverviewWhyValid(
        { title: "   ", detail: "Valid rationale", tag: "inferred" },
        OVERVIEW_SUMMARY,
        WHAT_ITEM,
      ),
    ).toBe(false);
    expect(
      isOverviewWhyValid(
        { title: "Rationale", detail: "", tag: "inferred" },
        OVERVIEW_SUMMARY,
        WHAT_ITEM,
      ),
    ).toBe(false);
  });

  it("rejects WHY items starting with 'What' or duplicating WHAT / summary (>85% token overlap)", () => {
    expect(
      isOverviewWhyValid(
        {
          title: "What the queue does",
          detail: "It processes jobs reliably.",
          tag: "inferred",
        },
        OVERVIEW_SUMMARY,
        WHAT_ITEM,
      ),
    ).toBe(false);

    expect(
      isOverviewWhyValid(
        {
          title: "PostgreSQL-backed job queue",
          detail:
            "Stores queued, processing, and dead-lettered jobs inside a single relational jobs table.",
          tag: "found_in_code",
        },
        OVERVIEW_SUMMARY,
        WHAT_ITEM,
      ),
    ).toBe(false);

    expect(
      computeNormalizedTokenOverlap(
        "A PostgreSQL-backed background job queue built in TypeScript",
        OVERVIEW_SUMMARY,
      ),
    ).toBeGreaterThan(0.85);
  });

  it("accepts a genuine rationale explaining why the design is right", () => {
    expect(
      isOverviewWhyValid(
        {
          title: "Avoids operating a separate broker",
          detail:
            "Keeping jobs in PostgreSQL allows atomic enqueueing alongside application writes and avoids running Redis or RabbitMQ at small-to-medium scale.",
          tag: "found_in_code",
        },
        OVERVIEW_SUMMARY,
        WHAT_ITEM,
      ),
    ).toBe(true);
  });
});
