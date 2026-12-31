import { describe, expect, it } from "vitest";
import {
  DEFAULT_TOKEN_BUDGET_CAP,
  estimateTokens,
  filterGitHubTree,
  MAX_SELECTED_FILES,
  MAX_TOKENS_PER_FILE,
  scoreHighSignalFile,
} from "./filter.github";
import type { GitHubTreeEntry } from "./filter.github";

describe("filterGitHubTree", () => {
  it("excludes universal multi-language noise, tests, lockfiles, generated files, styling, and demo fixtures while preserving manifests and lib logic", () => {
    const entries: GitHubTreeEntry[] = [
      // Dependencies across ecosystems
      { path: "node_modules/react/index.js", size: 1200, type: "blob" },
      { path: ".venv/lib/python3.11/site.py", size: 800, type: "blob" },
      { path: "services/api/__pycache__/app.cpython-311.pyc", size: 500, type: "blob" },
      { path: "ios/Pods/AFNetworking/AF.m", size: 900, type: "blob" },
      // Git metadata
      { path: ".git/HEAD", size: 23, type: "blob" },
      // Build outputs
      { path: "dist/index.js", size: 12_000, type: "blob" },
      { path: ".next/server/app/page.js", size: 18_000, type: "blob" },
      { path: "bin/Debug/app.dll", size: 4_000, type: "blob" },
      { path: "obj/Release/net8.0/app.cs", size: 1_200, type: "blob" },
      { path: "pkg.egg-info/PKG-INFO", size: 400, type: "blob" },
      // Lockfiles
      { path: "package-lock.json", size: 240_000, type: "blob" },
      { path: "Cargo.lock", size: 80_000, type: "blob" },
      { path: "poetry.lock", size: 90_000, type: "blob" },
      { path: "flake.lock", size: 10_000, type: "blob" },
      { path: "pubspec.lock", size: 15_000, type: "blob" },
      // Images/media
      { path: "public/paliwanag_logo.svg", size: 8_345, type: "blob" },
      // Generated & minified
      { path: "proto/orders.pb.go", size: 2_000, type: "blob" },
      { path: "proto/orders_pb2.py", size: 2_000, type: "blob" },
      { path: "src/schema.generated.ts", size: 3_000, type: "blob" },
      { path: "public/app.bundle.js", size: 8_000, type: "blob" },
      { path: "src/app.min.js", size: 4_000, type: "blob" },
      // Tests, specs, fixtures, mocks, stories
      { path: "src/queue/worker.test.ts", size: 1_600, type: "blob" },
      { path: "src/queue/worker.spec.ts", size: 1_400, type: "blob" },
      { path: "pkg/server/handler_test.go", size: 1_200, type: "blob" },
      { path: "api/test_auth.py", size: 900, type: "blob" },
      { path: "api/auth_test.py", size: 900, type: "blob" },
      { path: "spec/models/user_spec.rb", size: 800, type: "blob" },
      { path: "src/test/java/OrderTest.java", size: 1_100, type: "blob" },
      { path: "Tests/BillingTests.cs", size: 1_100, type: "blob" },
      { path: "src/Button.stories.tsx", size: 1_000, type: "blob" },
      { path: "src/__mocks__/github.ts", size: 500, type: "blob" },
      { path: "src/fixtures/sample.json", size: 500, type: "blob" },
      // Styling, boilerplate constants & demo fixtures
      { path: "src/app/globals.css", size: 3_000, type: "blob" },
      { path: "src/styles/theme.scss", size: 1_200, type: "blob" },
      { path: "src/shared/Button/button.styles.ts", size: 800, type: "blob" },
      { path: "src/features/Hero/heroView.constants.ts", size: 1_200, type: "blob" },
      { path: "src/lib/demo/note.demo.ts", size: 24_000, type: "blob" },
      { path: "samples/example.ts", size: 900, type: "blob" },
      // Tree entry (ignored)
      { path: "src", type: "tree" },
      // LICENSE and CI workflows (excluded for standard app repos)
      { path: "LICENSE", size: 1_070, type: "blob" },
      { path: ".github/workflows/ci.yml", size: 1_800, type: "blob" },
      // High-signal production files (MUST be kept)
      { path: "README.md", size: 1_200, type: "blob" },
      { path: "package.json", size: 600, type: "blob" },
      { path: "db/schema.sql", size: 900, type: "blob" },
      { path: "next.config.ts", size: 320, type: "blob" },
      { path: "src/lib/ai/client.ai.ts", size: 2_400, type: "blob" },
      { path: "src/app/page.tsx", size: 1_100, type: "blob" },
    ];

    const result = filterGitHubTree(entries);
    expect(result.highSignalFiles.map((f) => f.path)).toEqual([
      "src/app/page.tsx",
      "db/schema.sql",
      "src/lib/ai/client.ai.ts",
      "package.json",
      "README.md",
      "next.config.ts",
    ]);
    expect(DEFAULT_TOKEN_BUDGET_CAP).toBeLessThanOrEqual(15_000);

    const totalExcluded = result.excludedNoise.reduce(
      (sum, group) => sum + group.count,
      0,
    );
    expect(result.highSignalFiles.length + totalExcluded).toBe(
      result.totalFilesScanned,
    );
    expect(result.tokenBudgetCap).toBe(DEFAULT_TOKEN_BUDGET_CAP);
    expect(result.maxSelectedFiles).toBe(MAX_SELECTED_FILES);
    expect(result.isTruncated).toBe(false);
  });

  it("scores entry points -> schemas -> core src/ -> manifests -> README -> config accurately", () => {
    expect(scoreHighSignalFile("src/app/page.tsx", 400)?.priority).toBe(100);
    expect(scoreHighSignalFile("prisma/schema.prisma", 400)?.priority).toBe(88);
    expect(scoreHighSignalFile("alembic/versions/001.py", 400)?.priority).toBe(88);
    expect(scoreHighSignalFile("src/services/billing.ts", 400)?.priority).toBe(80);
    expect(scoreHighSignalFile("src/utils/format.ts", 400)?.priority).toBe(80);
    expect(scoreHighSignalFile("Cargo.toml", 400)?.priority).toBe(70);
    expect(scoreHighSignalFile("App.csproj", 400)?.priority).toBe(70);
    expect(scoreHighSignalFile("README.md", 400)?.priority).toBe(65);
    expect(scoreHighSignalFile("ARCHITECTURE.md", 400)?.priority).toBe(65);
    expect(scoreHighSignalFile("next.config.ts", 400)?.priority).toBe(55);
    expect(
      scoreHighSignalFile("src/features/Footer/model/types/footerView.types.ts", 86)
        ?.priority,
    ).toBe(30);
    expect(
      scoreHighSignalFile("src/features/Notes/view/components/Badge.tsx", 600)
        ?.priority,
    ).toBe(30);
    // Broad `models/` dir must NOT trigger schema priority (88)
    expect(scoreHighSignalFile("models/user.ts", 400)?.priority).toBe(45);
  });

  it("recognizes multi-language entry points across Go, Rust, Python, Java, C#, and Ruby", () => {
    const entryPoints = [
      "main.go",
      "cmd/server/main.go",
      "src/lib.rs",
      "src/main.rs",
      "Program.cs",
      "wsgi.py",
      "Application.java",
      "src/main/java/Application.java",
      "config/routes.rb",
    ];

    for (const filePath of entryPoints) {
      expect(scoreHighSignalFile(filePath, 400)?.priority).toBe(100);
    }
  });

  it("enforces MAX_TOKENS_PER_FILE, MAX_SELECTED_FILES, DEFAULT_TOKEN_BUDGET_CAP, deduplication, and same-tier diversity", () => {
    const oversizedBytes = (MAX_TOKENS_PER_FILE + 500) * 4;
    const entries: GitHubTreeEntry[] = [
      // Duplicate paths with Windows backslash normalization
      { path: "README.md", size: 400, type: "blob" },
      { path: "\\README.md", size: 400, type: "blob" },
      // Oversized file should be skipped without starving smaller files
      { path: "src/lib/huge-generated-like.ts", size: oversizedBytes, type: "blob" },
      // Multiple files in same tier across two directories (diversity test)
      { path: "src/alpha/a1.ts", size: 400, type: "blob" },
      { path: "src/alpha/a2.ts", size: 400, type: "blob" },
      { path: "src/alpha/a3.ts", size: 400, type: "blob" },
      { path: "src/beta/b1.ts", size: 400, type: "blob" },
      { path: "src/beta/b2.ts", size: 400, type: "blob" },
    ];

    const result = filterGitHubTree(entries, {
      maxSelectedFiles: 4,
      tokenBudgetCap: 10_000,
    });

    // Oversized file skipped cleanly
    expect(result.oversizedSkippedCount).toBe(1);
    expect(result.oversizedSkippedPaths).toEqual([
      "src/lib/huge-generated-like.ts",
    ]);
    // Capped at maxSelectedFiles = 4, no duplicate README, and round-robin diversity picks beta/b1 before alpha/a2
    expect(result.highSignalFiles.map((f) => f.path)).toEqual([
      "src/alpha/a1.ts",
      "src/beta/b1.ts",
      "src/alpha/a2.ts",
      "src/beta/b2.ts",
    ]);
    expect(result.budgetSkippedCount).toBe(2);
    expect(result.budgetSkippedPaths).toEqual(["src/alpha/a3.ts", "README.md"]);
    expect(result.isTruncated).toBe(true);
  });

  it("keeps workflows when the repository is primarily about CI workflows", () => {
    const entries: GitHubTreeEntry[] = [
      { path: ".github/workflows/release.yml", size: 600, type: "blob" },
      { path: "README.md", size: 400, type: "blob" },
    ];
    const result = filterGitHubTree(entries);
    expect(result.highSignalFiles.map((f) => f.path)).toContain(
      ".github/workflows/release.yml",
    );
  });

  it("estimates at least 1 token even for empty files", () => {
    expect(estimateTokens(0)).toBe(1);
    expect(estimateTokens(100)).toBe(25);
  });

  it("always excludes all .env* files, private keys, and credential files", () => {
    const entries: GitHubTreeEntry[] = [
      { path: ".env", size: 200, type: "blob" },
      { path: ".env.local", size: 200, type: "blob" },
      { path: ".env.production", size: 200, type: "blob" },
      { path: ".env.example", size: 200, type: "blob" },
      { path: "certs/server.pem", size: 200, type: "blob" },
      { path: "certs/private.key", size: 200, type: "blob" },
      { path: ".ssh/id_rsa", size: 200, type: "blob" },
      { path: "credentials.json", size: 200, type: "blob" },
      { path: "README.md", size: 400, type: "blob" },
    ];

    const result = filterGitHubTree(entries);
    const selectedPaths = result.highSignalFiles.map((file) => file.path);

    expect(selectedPaths).toContain("README.md");
    expect(selectedPaths).not.toContain(".env");
    expect(selectedPaths).not.toContain(".env.local");
    expect(selectedPaths).not.toContain(".env.production");
    expect(selectedPaths).not.toContain(".env.example");
    expect(selectedPaths).not.toContain("certs/server.pem");
    expect(selectedPaths).not.toContain("certs/private.key");
    expect(selectedPaths).not.toContain(".ssh/id_rsa");
    expect(selectedPaths).not.toContain("credentials.json");
  });
});
