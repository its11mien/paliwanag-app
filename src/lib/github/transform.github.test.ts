import { describe, expect, it } from "vitest";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import {
  buildTransformedRepoPayload,
  extractReadmeFirstSection,
  OMISSION_MARKER,
  stripCodeNoise,
  stripCStyleNoise,
  truncateLinesToBudget,
} from "./transform.github";

describe("transform.github", () => {
  it("preserves comment-like text inside single, double, and template strings while stripping whole-line comments and blank lines", () => {
    const source = [
      "/*",
      " * Copyright (c) 2026 Example Corp.",
      " * MIT License",
      " */",
      "",
      "// Regular whole-line comment to strip",
      'const url = "https://example.com//not-a-comment";',
      "const single = '/* also not a comment */';",
      "const tpl = `line1 // still inside template",
      "/* still inside template */ ${getValue('// nested string')}`;",
      "// TODO: keep this important marker",
      "// FIXME: keep this too",
      "// WHY: explains concurrency choice",
      "// HACK: workaround for Safari",
      "",
      "export function run() {",
      "  return url + single + tpl; // inline comment stays with code",
      "}",
    ].join("\n");

    const stripped = stripCStyleNoise(source);

    // License header & regular whole-line comment removed
    expect(stripped).not.toContain("Copyright (c) 2026");
    expect(stripped).not.toContain("Regular whole-line comment to strip");
    // Strings and template literals with comment-like text preserved verbatim
    expect(stripped).toContain('"https://example.com//not-a-comment"');
    expect(stripped).toContain("'/* also not a comment */'");
    expect(stripped).toContain("line1 // still inside template");
    expect(stripped).toContain("/* still inside template */");
    expect(stripped).toContain("getValue('// nested string')");
    // TODO / FIXME / WHY / HACK comments preserved
    expect(stripped).toContain("// TODO: keep this important marker");
    expect(stripped).toContain("// FIXME: keep this too");
    expect(stripped).toContain("// WHY: explains concurrency choice");
    expect(stripped).toContain("// HACK: workaround for Safari");
    // No blank lines
    expect(stripped.split("\n").every((line) => line.trim().length > 0)).toBe(
      true,
    );
  });

  it("strips Python/YAML hash comments and SQL -- comments while keeping TODO/WHY comments", () => {
    const py = [
      "# Copyright 2026 Acme",
      "# regular comment",
      "# WHY: atomic lock",
      "",
      'msg = "# not a comment"',
    ].join("\n");
    const strippedPy = stripCodeNoise(py, "worker.py");
    expect(strippedPy).not.toContain("regular comment");
    expect(strippedPy).toContain("# WHY: atomic lock");
    expect(strippedPy).toContain('msg = "# not a comment"');

    const sql = [
      "-- regular SQL comment",
      "-- TODO: add index",
      "SELECT * FROM jobs;",
    ].join("\n");
    const strippedSql = stripCodeNoise(sql, "schema.sql");
    expect(strippedSql).not.toContain("regular SQL comment");
    expect(strippedSql).toContain("-- TODO: add index");
    expect(strippedSql).toContain("SELECT * FROM jobs;");
  });

  it("keeps only the first section of README.md and appends omission marker", () => {
    const readme = [
      "# Project Title",
      "",
      "Short intro paragraph explaining the repo.",
      "",
      "## Installation",
      "npm install",
      "",
      "## Contributing",
      "PRs welcome.",
    ].join("\n");

    const firstSection = extractReadmeFirstSection(readme);
    expect(firstSection).toContain("# Project Title");
    expect(firstSection).toContain("Short intro paragraph");
    expect(firstSection).not.toContain("## Installation");
    expect(firstSection).toContain(OMISSION_MARKER);
  });

  it("never cuts mid-line when truncating and marks omissions cleanly", () => {
    const text = [
      "const lineOne = 1;",
      "const lineTwoIsLongerThanTwentyChars = 2;",
      "const lineThree = 3;",
    ].join("\n");

    const result = truncateLinesToBudget(text, 45);
    expect(result.truncated).toBe(true);
    expect(result.text.endsWith(OMISSION_MARKER)).toBe(true);
    expect(result.text).toContain("const lineOne = 1;");
    expect(result.text).not.toContain("lineTwoIsLongerThan");
  });

  it("builds a budget-capped payload and tracks transformed text per file and skipped files", () => {
    const payload = buildTransformedRepoPayload(DEMO_REPO, 500);
    expect(payload.includedPaths.length).toBeGreaterThan(0);
    expect(payload.transformedByPath.size).toBe(payload.includedPaths.length);
    expect(payload.skippedPaths.length).toBeGreaterThan(0);
    expect(payload.isTruncated).toBe(true);
    expect(payload.promptText).toContain("Skipped due to token cap:");
  });

  it("caps individual large files at 1,200 tokens with line-boundary omission marker so one file cannot starve the 15k budget", () => {
    const hugeLines = Array.from(
      { length: 220 },
      (_, idx) => `export const value_${idx} = "line payload ${idx} for testing truncation";`,
    ).join("\n");

    const payload = buildTransformedRepoPayload({
      ...DEMO_REPO,
      tokenBudgetCap: 15_000,
      highSignalFiles: [
        {
          path: "src/features/HugeView.tsx",
          size: hugeLines.length,
          signalReason: "Production source implementation",
          estimatedTokens: Math.ceil(hugeLines.length / 4),
          content: hugeLines,
        },
      ],
    });

    const transformed = payload.transformedByPath.get("src/features/HugeView.tsx") ?? "";
    expect(transformed.endsWith(OMISSION_MARKER)).toBe(true);
    expect(Math.ceil(transformed.length / 4)).toBeLessThanOrEqual(1_200);
  });
});
