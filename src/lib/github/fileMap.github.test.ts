import { describe, expect, it } from "vitest";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import type { RepoFile } from "@/lib/types/repo.types";
import {
  buildFileMap,
  MAX_FILE_MAP_NODES,
  parseJsTsImports,
} from "./fileMap.github";

const makeFile = (path: string, content: string): RepoFile => ({
  path,
  size: content.length,
  estimatedTokens: Math.max(1, Math.ceil(content.length / 4)),
  signalReason: "Source file",
  content,
});

describe("fileMap.github", () => {
  it("returns null for non-JS/TS repositories so the File Map tab stays hidden", () => {
    const pyFiles = [
      makeFile("main.py", "import os\nprint('hi')"),
      makeFile("deploy.sh", "#!/bin/bash\necho ok"),
    ];
    expect(buildFileMap(pyFiles)).toBeNull();
  });

  it("parses static, type-only, dynamic imports while ignoring commented-out imports", () => {
    const code = `
      // import { ignored } from "./ignored";
      /* import { alsoIgnored } from "./block"; */
      import type { Job } from "./types.js";
      import { run } from "@/queue/worker";
      const lazy = () => import("./lazy.js");
    `;
    const imports = parseJsTsImports(code);
    expect(imports).toEqual([
      { specifier: "./types.js", kind: "type_import" },
      { specifier: "@/queue/worker", kind: "import" },
      { specifier: "./lazy.js", kind: "dynamic_import" },
    ]);
  });

  it("resolves tsconfig path aliases, .js->.ts, index barrels, unscanned targets, and detects cycles", () => {
    const files: RepoFile[] = [
      makeFile(
        "tsconfig.json",
        JSON.stringify({
          compilerOptions: {
            baseUrl: ".",
            paths: { "@/*": ["src/*"] },
          },
        }),
      ),
      makeFile(
        "src/app.ts",
        `import { a } from "@/alpha";\nimport type { Missing } from "./not-fetched";`,
      ),
      makeFile("src/alpha/index.ts", `import { b } from "../beta.js";`),
      makeFile("src/beta.ts", `import { a } from "./alpha";`),
    ];

    const map = buildFileMap(files);
    expect(map).not.toBeNull();
    if (!map) return;

    // Resolves @/alpha -> src/alpha/index.ts and ../beta.js -> src/beta.ts
    expect(
      map.edges.some(
        (e) => e.source === "src/app.ts" && e.target === "src/alpha/index.ts",
      ),
    ).toBe(true);
    expect(
      map.edges.some(
        (e) => e.source === "src/alpha/index.ts" && e.target === "src/beta.ts",
      ),
    ).toBe(true);

    // Detects cycle between alpha and beta
    expect(map.cycles.length).toBeGreaterThanOrEqual(1);
    expect(map.edges.some((e) => e.isCycle)).toBe(true);

    // Marks unfetched local import as unscanned
    expect(
      map.nodes.some((n) => n.path === "src/not-fetched" && n.isUnscanned),
    ).toBe(true);
  });

  it("links DEMO_REPO API, worker, and db/schema.sql via shares table edges", () => {
    const map = buildFileMap(DEMO_REPO.highSignalFiles);
    expect(map).not.toBeNull();
    expect(map?.hasTableLinks).toBe(true);
    expect(
      map?.edges.some(
        (e) => e.kind === "shares_table" && e.label?.includes("jobs"),
      ),
    ).toBe(true);
  });

  it("never misclassifies JS/TS imports like `from 'next/navigation'` as shared SQL tables", () => {
    const nextAppFiles: RepoFile[] = [
      makeFile(
        "src/app/layout.tsx",
        `import type { Metadata } from "next";\nimport { Inter } from "next/font/google";\nexport const metadata: Metadata = {};`,
      ),
      makeFile(
        "src/app/page.tsx",
        `import { useRouter } from "next/navigation";\nexport default function Page() { return null; }`,
      ),
      makeFile(
        "src/features/Hero/HeroView.tsx",
        `import Link from "next/link";\nexport function HeroView() { return null; }`,
      ),
    ];

    const map = buildFileMap(nextAppFiles);
    expect(map).not.toBeNull();
    expect(map?.hasTableLinks).toBe(false);
    expect(map?.edges.some((e) => e.kind === "shares_table")).toBe(false);
  });

  it("links Prisma schema models to JS/TS files that query them via SQL", () => {
    const prismaFiles: RepoFile[] = [
      makeFile("prisma/schema.prisma", "model Invoice {\n  id String @id\n}"),
      makeFile(
        "src/billing.ts",
        `export const q = "SELECT * FROM invoice WHERE id = $1";`,
      ),
    ];

    const map = buildFileMap(prismaFiles);
    expect(map).not.toBeNull();
    expect(map?.hasTableLinks).toBe(true);
    expect(
      map?.edges.some(
        (e) => e.kind === "shares_table" && e.label === "shares table: invoice",
      ),
    ).toBe(true);
  });

  it("caps file map at 12 files and reports overflowCount", () => {
    const manyFiles = Array.from({ length: 16 }, (_, idx) =>
      makeFile(`src/mod-${idx + 1}.ts`, `export const v${idx + 1} = ${idx};`),
    );
    const map = buildFileMap(manyFiles);
    expect(map?.nodes).toHaveLength(MAX_FILE_MAP_NODES);
    expect(map?.overflowCount).toBe(4);
  });
});
