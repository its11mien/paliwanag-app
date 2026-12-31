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
  it("returns null for unsupported non-code repositories (e.g. shell/html only) so File Map hides cleanly", () => {
    const unsupportedFiles = [
      makeFile("deploy.sh", "#!/bin/bash\necho ok"),
      makeFile("index.html", "<h1>Hello</h1>"),
    ];
    expect(buildFileMap(unsupportedFiles)).toBeNull();
  });

  it("parses local Python and Go imports while ignoring stdlib and external packages", () => {
    const pyFiles = [
      makeFile("app/main.py", "import os\nfrom app.worker import run\n"),
      makeFile("app/worker.py", "def run():\n  return True\n"),
    ];
    const pyMap = buildFileMap(pyFiles);
    expect(pyMap).not.toBeNull();
    expect(
      pyMap?.edges.some(
        (e) => e.source === "app/main.py" && e.target === "app/worker.py",
      ),
    ).toBe(true);

    const goFiles = [
      makeFile(
        "cmd/server/main.go",
        'package main\nimport (\n  "fmt"\n  "github.com/acme/repo/internal/queue"\n)\n',
      ),
      makeFile("internal/queue/worker.go", "package queue\nfunc Start() {}\n"),
    ];
    const goMap = buildFileMap(goFiles);
    expect(goMap).not.toBeNull();
    expect(
      goMap?.edges.some(
        (e) =>
          e.source === "cmd/server/main.go" &&
          e.target === "internal/queue/worker.go",
      ),
    ).toBe(true);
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

  it("caps file map at 20 files and reports overflowCount", () => {
    const manyFiles = Array.from({ length: 24 }, (_, idx) =>
      makeFile(`src/mod-${idx + 1}.ts`, `export const v${idx + 1} = ${idx};`),
    );
    const map = buildFileMap(manyFiles);
    expect(map?.nodes).toHaveLength(MAX_FILE_MAP_NODES);
    expect(map?.overflowCount).toBe(4);
  });

  it("resolves imports against full-tree paths (allTreePaths) as unscanned nodes and defaults @/* to src/*", () => {
    const files: RepoFile[] = [
      makeFile("src/app/page.tsx", `import { HeroView } from "@/features/Hero/HeroView";\nexport default function Page() { return <HeroView />; }`),
    ];
    const allTreePaths = [
      "src/app/page.tsx",
      "src/features/Hero/HeroView.tsx",
      "README.md",
    ];

    const map = buildFileMap(files, allTreePaths);
    expect(map).not.toBeNull();
    expect(
      map?.edges.some(
        (e) =>
          e.source === "src/app/page.tsx" &&
          e.target === "src/features/Hero/HeroView.tsx",
      ),
    ).toBe(true);
    expect(
      map?.nodes.some(
        (n) => n.path === "src/features/Hero/HeroView.tsx" && n.isUnscanned,
      ),
    ).toBe(true);
  });

  it("resolves tsconfig.json extends chains for custom path aliases", () => {
    const files: RepoFile[] = [
      makeFile(
        "tsconfig.base.json",
        JSON.stringify({
          compilerOptions: {
            baseUrl: ".",
            paths: { "~/*": ["src/core/*"] },
          },
        }),
      ),
      makeFile(
        "tsconfig.json",
        JSON.stringify({ extends: "./tsconfig.base.json" }),
      ),
      makeFile("src/index.ts", `import { boot } from "~/boot";\nboot();`),
      makeFile("src/core/boot.ts", `export const boot = () => true;`),
    ];

    const map = buildFileMap(files);
    expect(
      map?.edges.some(
        (e) => e.source === "src/index.ts" && e.target === "src/core/boot.ts",
      ),
    ).toBe(true);
  });

  it("emits Next.js App Router framework (layout -> page) and navigation (href / router.push) edges", () => {
    const files: RepoFile[] = [
      makeFile(
        "src/app/layout.tsx",
        `export default function RootLayout({ children }: { children: React.ReactNode }) { return <html><body>{children}</body></html>; }`,
      ),
      makeFile(
        "src/app/page.tsx",
        `import Link from "next/link";\nexport default function Home() { return <Link href="/files?mode=demo">Start</Link>; }`,
      ),
      makeFile(
        "src/app/files/page.tsx",
        `import { useRouter } from "next/navigation";\nexport default function FilesPage() { const router = useRouter(); router.push("/key"); return null; }`,
      ),
      makeFile(
        "src/app/key/page.tsx",
        `export default function KeyPage() { return null; }`,
      ),
    ];

    const map = buildFileMap(files);
    expect(map).not.toBeNull();
    expect(
      map?.edges.some(
        (e) =>
          e.source === "src/app/layout.tsx" &&
          e.target === "src/app/page.tsx" &&
          e.kind === "framework",
      ),
    ).toBe(true);
    expect(
      map?.edges.some(
        (e) =>
          e.source === "src/app/page.tsx" &&
          e.target === "src/app/files/page.tsx" &&
          e.kind === "navigates",
      ),
    ).toBe(true);
    expect(
      map?.edges.some(
        (e) =>
          e.source === "src/app/files/page.tsx" &&
          e.target === "src/app/key/page.tsx" &&
          e.kind === "navigates",
      ),
    ).toBe(true);
  });

  it("resolves Python src/ roots, __init__.py packages, and Go go.mod module prefixes", () => {
    const pyFiles: RepoFile[] = [
      makeFile("src/pkg/app.py", "from pkg.db import connect\n"),
      makeFile("src/pkg/db/__init__.py", "def connect(): return True\n"),
    ];
    const pyMap = buildFileMap(pyFiles);
    expect(
      pyMap?.edges.some(
        (e) =>
          e.source === "src/pkg/app.py" &&
          e.target === "src/pkg/db/__init__.py",
      ),
    ).toBe(true);

    const goFiles: RepoFile[] = [
      makeFile("go.mod", "module example.com/myservice\n\ngo 1.23\n"),
      makeFile(
        "cmd/api/main.go",
        'package main\nimport "example.com/myservice/pkg/store"\n',
      ),
      makeFile("pkg/store/repo.go", "package store\nfunc Save() {}\n"),
    ];
    const goMap = buildFileMap(goFiles);
    expect(
      goMap?.edges.some(
        (e) =>
          e.source === "cmd/api/main.go" && e.target === "pkg/store/repo.go",
      ),
    ).toBe(true);
  });
});
