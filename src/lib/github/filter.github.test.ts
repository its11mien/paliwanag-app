import { describe, expect, it } from "vitest";
import {
  DEFAULT_TOKEN_BUDGET_CAP,
  estimateTokens,
  filterGitHubTree,
} from "./filter.github";
import type { GitHubTreeEntry } from "./filter.github";

describe("filterGitHubTree", () => {
  it("excludes 100% of node_modules, .git, lockfiles, images/media, and build directories", () => {
    const entries: GitHubTreeEntry[] = [
      // Noise: dependencies
      { path: "node_modules/react/index.js", size: 1200, type: "blob" },
      { path: "apps/web/node_modules/next/package.json", size: 800, type: "blob" },
      // Noise: .git
      { path: ".git/HEAD", size: 23, type: "blob" },
      { path: ".git/objects/pack/pack-123.idx", size: 4000, type: "blob" },
      // Noise: lockfiles
      { path: "package-lock.json", size: 240_000, type: "blob" },
      { path: "pnpm-lock.yaml", size: 150_000, type: "blob" },
      { path: "yarn.lock", size: 180_000, type: "blob" },
      { path: "bun.lockb", size: 95_000, type: "blob" },
      // Noise: images & media
      { path: "public/logo.png", size: 15_000, type: "blob" },
      { path: "public/paliwanag_logo.svg", size: 8_345, type: "blob" },
      { path: "assets/demo.mp4", size: 4_000_000, type: "blob" },
      { path: "assets/hero.webp", size: 22_000, type: "blob" },
      // Noise: build folders
      { path: "dist/index.js", size: 12_000, type: "blob" },
      { path: ".next/server/app/page.js", size: 18_000, type: "blob" },
      { path: "out/index.html", size: 6_400, type: "blob" },
      { path: "build/bundle.js", size: 9_000, type: "blob" },
      { path: "coverage/lcov.info", size: 4_200, type: "blob" },
      // Directories (tree entries should be ignored)
      { path: "src", type: "tree" },
      // High-signal files
      { path: "README.md", size: 1200, type: "blob" },
      { path: "package.json", size: 600, type: "blob" },
      { path: "db/schema.sql", size: 900, type: "blob" },
      { path: "next.config.ts", size: 320, type: "blob" },
      { path: "src/queue/worker.ts", size: 1600, type: "blob" },
    ];

    const result = filterGitHubTree(entries);
    const queuedPaths = result.highSignalFiles.map((file) => file.path);

    expect(queuedPaths).toEqual([
      "README.md",
      "package.json",
      "db/schema.sql",
      "next.config.ts",
      "src/queue/worker.ts",
    ]);

    expect(
      queuedPaths.some(
        (filePath) =>
          filePath.includes("node_modules") ||
          filePath.includes(".git") ||
          filePath.includes("dist/") ||
          filePath.includes(".next/") ||
          filePath.includes("out/") ||
          filePath.includes("build/") ||
          filePath.includes("coverage/") ||
          /(lock\.json|lock\.yaml|yarn\.lock|bun\.lockb|\.png|\.svg|\.mp4|\.webp)$/i.test(
            filePath,
          ),
      ),
    ).toBe(false);

    expect(result.totalFilesScanned).toBe(22);
    expect(result.tokenBudgetCap).toBe(DEFAULT_TOKEN_BUDGET_CAP);
    expect(result.isTruncated).toBe(false);

    const groupCounts = new Map(
      result.excludedNoise.map((group) => [group.category, group.count]),
    );
    expect(groupCounts.get("dependencies")).toBe(2);
    expect(groupCounts.get("git_metadata")).toBe(2);
    expect(groupCounts.get("lockfiles")).toBe(4);
    expect(groupCounts.get("images_media")).toBe(4);
    expect(groupCounts.get("build_output")).toBe(5);
  });

  it("prioritizes README, manifests, schemas, config, and entry files before truncating at the token cap", () => {
    const entries: GitHubTreeEntry[] = [
      { path: "src/utils/helper.ts", size: 4000, type: "blob" }, // 1000 tokens (priority 50)
      { path: "src/app/page.tsx", size: 800, type: "blob" }, // 200 tokens (priority 75)
      { path: "package.json", size: 400, type: "blob" }, // 100 tokens (priority 90)
      { path: "README.md", size: 800, type: "blob" }, // 200 tokens (priority 100)
      { path: "prisma/schema.prisma", size: 400, type: "blob" }, // 100 tokens (priority 85)
    ];

    const result = filterGitHubTree(entries, { tokenBudgetCap: 600 });

    expect(result.highSignalFiles.map((file) => file.path)).toEqual([
      "README.md",
      "package.json",
      "prisma/schema.prisma",
      "src/app/page.tsx",
    ]);
    expect(result.queuedTokens).toBe(600);
    expect(result.isTruncated).toBe(true);
    const totalExcluded = result.excludedNoise.reduce(
      (sum, group) => sum + group.count,
      0,
    );
    expect(result.highSignalFiles.length + totalExcluded).toBe(
      result.totalFilesScanned,
    );
  });

  it("estimates at least 1 token even for empty files", () => {
    expect(estimateTokens(0)).toBe(1);
    expect(estimateTokens(100)).toBe(25);
  });
});
