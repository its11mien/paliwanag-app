import { describe, expect, it } from "vitest";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { EXPORT_ATTRIBUTION_FOOTER } from "@/lib/export/googleDocs.export";
import { buildMcpPack } from "./mcpPack.export";

describe("mcpPack.export", () => {
  it("generates valid MCP JSON config and a grounded What/How/Why prompt pack", () => {
    const pack = buildMcpPack(DEMO_REPO);

    const parsedConfig = JSON.parse(pack.mcpConfigJson) as {
      mcpServers: { github: { command: string } };
      paliwanagTarget: { repository: string };
    };
    expect(parsedConfig.mcpServers.github.command).toBe("npx");
    expect(parsedConfig.paliwanagTarget.repository).toBe("sample-dev/task-queue");

    expect(pack.promptPack).toContain("What — Project Overview");
    expect(pack.promptPack).toContain("Top 10 Interview Q&As");
    expect(pack.promptPack).toContain("src/queue/worker.ts");
    expect(pack.promptPack).toContain(EXPORT_ATTRIBUTION_FOOTER);
    expect(pack.combinedMarkdown).toContain("```json");
  });

  it("handles empty high-signal files and omitted excluded noise gracefully", () => {
    const emptyPack = buildMcpPack({
      ...DEMO_REPO,
      highSignalFiles: [],
      excludedNoise: [],
    });

    expect(emptyPack.promptPack).toContain("_No high-signal files queued._");
    expect(emptyPack.promptPack).not.toContain("## Excluded Noise");
    expect(emptyPack.promptPack).not.toContain("## Captured High-Signal File Contents");
  });

  it("embeds stripped and redacted file contents rather than raw comments and blank lines", () => {
    const pack = buildMcpPack({
      ...DEMO_REPO,
      highSignalFiles: [
        {
          path: "src/lib/sample.ts",
          size: 300,
          signalReason: "Core architecture or business logic",
          estimatedTokens: 75,
          content: [
            "// Regular comment that should be stripped",
            "",
            "// WHY: keep rationale comment",
            "export const ok = true;",
          ].join("\n"),
        },
      ],
    });

    expect(pack.promptPack).not.toContain("Regular comment that should be stripped");
    expect(pack.promptPack).toContain("// WHY: keep rationale comment");
    expect(pack.promptPack).toContain("export const ok = true;");
  });
});
