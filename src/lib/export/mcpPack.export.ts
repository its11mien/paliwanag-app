import { EXPORT_ATTRIBUTION_FOOTER } from "@/lib/export/googleDocs.export";
import { buildTransformedRepoPayload } from "@/lib/github/transform.github";
import type { ScannedRepo } from "@/lib/types/repo.types";

export interface McpPackBundle {
  readonly mcpConfigJson: string;
  readonly promptPack: string;
  readonly combinedMarkdown: string;
}

export const buildMcpConfigSnippet = (repo: ScannedRepo): string => {
  const config = {
    mcpServers: {
      github: {
        command: "npx",
        args: ["-y", "@modelcontextprotocol/server-github"],
        env: {
          GITHUB_PERSONAL_ACCESS_TOKEN: "<YOUR_GITHUB_PAT>",
        },
      },
    },
    paliwanagTarget: {
      repository: `${repo.owner}/${repo.name}`,
      defaultBranch: repo.defaultBranch,
      url: repo.url,
    },
  };

  return JSON.stringify(config, null, 2);
};

export const buildKeylessPromptPack = (repo: ScannedRepo): string => {
  const payload = buildTransformedRepoPayload(repo);
  const fileByPath = new Map(repo.highSignalFiles.map((f) => [f.path, f]));

  const includedFiles = payload.includedPaths
    .map((path) => fileByPath.get(path))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));

  const fileManifest = includedFiles
    .map((file, index) => {
      const transformed = payload.transformedByPath.get(file.path) ?? "";
      const estTokens = Math.max(1, Math.ceil(transformed.length / 4));
      return `${index + 1}. \`${file.path}\` — ${file.signalReason} (~${estTokens} tokens)`;
    })
    .join("\n");

  const inlineFiles = includedFiles
    .filter((file) => Boolean(file.content?.trim()))
    .map((file) => {
      const stripped = payload.transformedByPath.get(file.path) ?? "";
      return `### ${file.path}\n\`\`\`\n${stripped}\n\`\`\``;
    })
    .join("\n\n");

  const excludedSummary = repo.excludedNoise
    .map((group) => `- ${group.category}: ${group.count} files skipped`)
    .join("\n");

  const effectiveTokens =
    includedFiles.length > 0 ? payload.estimatedTokens : 0;

  const sections = [
    `# Paliwanag Interview Prompt Pack — ${repo.owner}/${repo.name}`,
    "",
    "## Instructions for Your AI / MCP Client",
    `Analyze \`${repo.owner}/${repo.name}\` (branch \`${repo.defaultBranch}\`, ${repo.url}) and generate structured **What / How / Why** technical interview notes.`,
    "",
    "Required output structure:",
    "1. **What — Project Overview**: problem solved, core capabilities, target use cases.",
    "2. **How — Architecture & Stack**: key libraries, boundaries, and design patterns.",
    "3. **How — Core Data Flow**: step-by-step lifecycle of the main user or system workflow.",
    "4. **Why — Key Trade-Offs & Decisions**: alternatives not chosen, constraints, and scaling limits.",
    "5. **Top 10 Interview Q&As**: sharp questions an interviewer will ask about this exact codebase with crisp answers.",
    "",
    "Confidence tagging rules:",
    '- Tag every claim directly backed by code as `[Found in code]` with the exact file path.',
    '- Tag engineering deductions not explicitly written in code as `[Inferred]`.',
    "",
    `## High-Signal Files (${includedFiles.length} queued, ~${effectiveTokens} / ${repo.tokenBudgetCap} tokens)`,
    fileManifest || "_No high-signal files queued._",
  ];

  if (excludedSummary) {
    sections.push("", "## Excluded Noise (Static-First Filter)", excludedSummary);
  }

  if (inlineFiles) {
    sections.push("", "## Captured High-Signal File Contents", inlineFiles);
  }

  sections.push("", "---", EXPORT_ATTRIBUTION_FOOTER);
  return sections.join("\n");
};

export const buildMcpPack = (repo: ScannedRepo): McpPackBundle => {
  const mcpConfigJson = buildMcpConfigSnippet(repo);
  const promptPack = buildKeylessPromptPack(repo);

  const combinedMarkdown = [
    "## MCP Client Configuration",
    "```json",
    mcpConfigJson,
    "```",
    "",
    promptPack,
  ].join("\n");

  return {
    mcpConfigJson,
    promptPack,
    combinedMarkdown,
  };
};
