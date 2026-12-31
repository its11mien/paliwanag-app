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
      "package.json",
      "README.md",
      "src/app/page.tsx",
      "db/schema.sql",
      "src/lib/ai/client.ai.ts",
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

  it("scores manifests -> README -> entry points -> schemas -> core logic -> config -> general source -> boilerplate accurately", () => {
    expect(scoreHighSignalFile("package.json", 400)?.priority).toBe(100);
    expect(scoreHighSignalFile("Cargo.toml", 400)?.priority).toBe(100);
    expect(scoreHighSignalFile("App.csproj", 400)?.priority).toBe(100);
    expect(scoreHighSignalFile("README.md", 400)?.priority).toBe(95);
    expect(scoreHighSignalFile("ARCHITECTURE.md", 400)?.priority).toBe(95);
    expect(scoreHighSignalFile("src/app/page.tsx", 400)?.priority).toBe(90);
    expect(scoreHighSignalFile("prisma/schema.prisma", 400)?.priority).toBe(85);
    expect(scoreHighSignalFile("alembic/versions/001.py", 400)?.priority).toBe(85);
    expect(scoreHighSignalFile("src/services/billing.ts", 400)?.priority).toBe(80);
    expect(scoreHighSignalFile("src/lib/ai/client.ai.ts", 400)?.priority).toBe(80);
    expect(scoreHighSignalFile("next.config.ts", 400)?.priority).toBe(55);
    expect(scoreHighSignalFile("src/utils/format.ts", 400)?.priority).toBe(45);
    expect(scoreHighSignalFile("models/user.ts", 400)?.priority).toBe(45);
    expect(
      scoreHighSignalFile("src/features/Footer/model/types/footerView.types.ts", 86)
        ?.priority,
    ).toBe(30);
    expect(
      scoreHighSignalFile("src/features/Notes/view/components/Badge.tsx", 600)
        ?.priority,
    ).toBe(30);
    // Framework boilerplate & tiny helpers demoted below core logic
    expect(scoreHighSignalFile("src/app/robots.ts", 200)?.priority).toBe(20);
    expect(scoreHighSignalFile("src/app/sitemap.ts", 200)?.priority).toBe(20);
    expect(scoreHighSignalFile("src/app/files/loading.tsx", 200)?.priority).toBe(20);
    expect(scoreHighSignalFile("src/shared/utils/cn.utils.ts", 200)?.priority).toBe(20);
    expect(scoreHighSignalFile("src/shared/types/ui.types.ts", 200)?.priority).toBe(20);
  });

  it("excludes setupTests.ts, vitest.setup.*, and jest.setup.* as test noise and ranks package.json and README above boilerplate", () => {
    const entries: GitHubTreeEntry[] = [
      { path: "src/setupTests.ts", size: 500, type: "blob" },
      { path: "vitest.setup.ts", size: 300, type: "blob" },
      { path: "jest.setup.js", size: 300, type: "blob" },
      { path: "src/app/robots.ts", size: 200, type: "blob" },
      { path: "src/app/files/loading.tsx", size: 300, type: "blob" },
      { path: "src/shared/utils/cn.utils.ts", size: 150, type: "blob" },
      { path: "src/lib/ai/client.ai.ts", size: 2400, type: "blob" },
      { path: "package.json", size: 600, type: "blob" },
      { path: "README.md", size: 1200, type: "blob" },
    ];

    const result = filterGitHubTree(entries);
    const paths = result.highSignalFiles.map((f) => f.path);
    expect(paths).not.toContain("src/setupTests.ts");
    expect(paths).not.toContain("vitest.setup.ts");
    expect(paths).not.toContain("jest.setup.js");
    expect(paths.indexOf("package.json")).toBeLessThan(paths.indexOf("src/app/robots.ts"));
    expect(paths.indexOf("README.md")).toBeLessThan(paths.indexOf("src/app/files/loading.tsx"));
    expect(paths.indexOf("src/lib/ai/client.ai.ts")).toBeLessThan(
      paths.indexOf("src/shared/utils/cn.utils.ts"),
    );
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
      expect(scoreHighSignalFile(filePath, 400)?.priority).toBe(90);
    }
  });

  it("enforces MAX_TOKENS_PER_FILE, MAX_SELECTED_FILES, DEFAULT_TOKEN_BUDGET_CAP, deduplication, and same-tier diversity", () => {
    const oversizedBytes = (MAX_TOKENS_PER_FILE + 500) * 4;
    const entries: GitHubTreeEntry[] = [
      // Duplicate paths with Windows backslash normalization
      { path: "README.md", size: 400, type: "blob" },
      { path: "\\README.md", size: 400, type: "blob" },
      // Oversized non-core file should be skipped without starving smaller files
      { path: "src/views/huge-generated-like.ts", size: oversizedBytes, type: "blob" },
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

    // Oversized non-core file skipped cleanly
    expect(result.oversizedSkippedCount).toBe(1);
    expect(result.oversizedSkippedPaths).toEqual([
      "src/views/huge-generated-like.ts",
    ]);
    // Capped at maxSelectedFiles = 4, no duplicate README, and round-robin diversity picks beta/b1 before alpha/a2
    expect(result.highSignalFiles.map((f) => f.path)).toEqual([
      "README.md",
      "src/alpha/a1.ts",
      "src/beta/b1.ts",
      "src/alpha/a2.ts",
    ]);
    expect(result.budgetSkippedCount).toBe(2);
    expect(result.budgetSkippedPaths).toEqual(["src/beta/b2.ts", "src/alpha/a3.ts"]);
    expect(result.isTruncated).toBe(true);
  });

  it("retains oversized high-priority core files (e.g. src/lib/ai/client.ai.ts > 14 KB) for downstream stripping and 1,200-token capping", () => {
    const entries: GitHubTreeEntry[] = [
      { path: "package.json", size: 800, type: "blob" },
      { path: "README.md", size: 2_000, type: "blob" },
      { path: "src/lib/ai/client.ai.ts", size: 24_000, type: "blob" },
      { path: "src/lib/github/filter.github.ts", size: 18_500, type: "blob" },
    ];

    const result = filterGitHubTree(entries);
    const paths = result.highSignalFiles.map((f) => f.path);

    expect(paths).toContain("src/lib/ai/client.ai.ts");
    expect(paths).toContain("src/lib/github/filter.github.ts");
    expect(result.oversizedSkippedPaths).not.toContain("src/lib/ai/client.ai.ts");
    expect(result.oversizedSkippedPaths).not.toContain(
      "src/lib/github/filter.github.ts",
    );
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
