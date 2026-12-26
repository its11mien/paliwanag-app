import { describe, expect, it } from "vitest";
import {
  calculateBudgetPercent,
  formatBytes,
  formatExcludedCategoryLabel,
  formatTokenBudget,
  resolveFileCategoryBadge,
} from "./fileReviewView.utils";

describe("fileReviewView.utils", () => {
  it.each([
    { bytes: 0, expected: "0 B" },
    { bytes: 512, expected: "512 B" },
    { bytes: 1024, expected: "1.0 KB" },
    { bytes: 8602, expected: "8.4 KB" },
    { bytes: 1_572_864, expected: "1.5 MB" },
  ])("formats $bytes bytes as $expected", ({ bytes, expected }) => {
    expect(formatBytes(bytes)).toBe(expected);
  });

  it("formats token budget with thousands separators", () => {
    expect(formatTokenBudget(9200, 60000)).toBe("9,200 / 60,000");
    expect(formatTokenBudget(0, 40000)).toBe("0 / 40,000");
  });

  it.each([
    { queued: 0, cap: 40000, expected: 0 },
    { queued: 10000, cap: 40000, expected: 25 },
    { queued: 50000, cap: 40000, expected: 100 },
    { queued: 1000, cap: 0, expected: 0 },
  ])(
    "calculates clamped budget percent ($queued / $cap -> $expected%)",
    ({ queued, cap, expected }) => {
      expect(calculateBudgetPercent(queued, cap)).toBe(expected);
    },
  );

  it.each([
    {
      path: "README.md",
      reason: "Project overview documentation",
      expectedLabel: "README",
    },
    {
      path: "package.json",
      reason: "Package manifest and dependency graph",
      expectedLabel: "Manifest",
    },
    {
      path: "db/schema.sql",
      reason: "Data schema and domain contracts",
      expectedLabel: "Schema",
    },
    {
      path: "src/api/enqueue.ts",
      reason: "Entry point, route, or core workflow",
      expectedLabel: "Route",
    },
    {
      path: "src/queue/worker.ts",
      reason: "Entry point, route, or core workflow",
      expectedLabel: "Entry",
    },
    {
      path: "next.config.ts",
      reason: "Architecture and runtime configuration",
      expectedLabel: "Config",
    },
    {
      path: "src/domain/pricing.ts",
      reason: "Source implementation",
      expectedLabel: "Core",
    },
  ])(
    "maps $path to category badge $expectedLabel",
    ({ path, reason, expectedLabel }) => {
      expect(resolveFileCategoryBadge(path, reason).label).toBe(expectedLabel);
    },
  );

  it("formats excluded noise categories into readable labels", () => {
    expect(formatExcludedCategoryLabel("dependencies")).toBe("Dependencies");
    expect(formatExcludedCategoryLabel("images_media")).toBe("Images & media");
  });
});
