import type { RepoFile } from "@/lib/types/repo.types";

export const MAX_FILE_MAP_NODES = 20;

export type FileMapEdgeKind =
  | "import"
  | "type_import"
  | "dynamic_import"
  | "shares_table"
  | "framework"
  | "navigates";

export interface FileMapNode {
  readonly id: string;
  readonly path: string;
  readonly label: string;
  readonly packageGroup?: string;
  readonly isEntry: boolean;
  readonly isUnscanned: boolean;
  readonly isInCycle: boolean;
  readonly degree: number;
}

export interface FileMapEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly kind: FileMapEdgeKind;
  readonly label?: string;
  readonly isCycle: boolean;
}

export interface FileMapGraph {
  readonly nodes: readonly FileMapNode[];
  readonly edges: readonly FileMapEdge[];
  readonly cycles: readonly (readonly string[])[];
  readonly overflowCount: number;
  readonly hasTableLinks: boolean;
  readonly isMonorepo: boolean;
}

const JS_TS_EXT_PATTERN = /\.(?:[cm]?[jt]sx?)$/i;
const PYTHON_EXT_PATTERN = /\.py$/i;
const GO_EXT_PATTERN = /\.go$/i;
const SUPPORTED_CODE_EXT_PATTERN = /\.(?:[cm]?[jt]sx?|py|go)$/i;
const ENTRY_FILE_PATTERN =
  /(?:^|\/)(?:index|main|app|server|worker|page|layout|route|enqueue|wsgi|asgi|manage)\.(?:[cm]?[jt]sx?|py|go)$/i;

export const parsePythonImports = (source: string): readonly ParsedImport[] => {
  const results: ParsedImport[] = [];
  const lines = source.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const fromMatch = line.match(/^from\s+(\.+[A-Za-z0-9_.]*|[A-Za-z_][A-Za-z0-9_.]*)\s+import\b/);
    if (fromMatch) {
      results.push({ specifier: fromMatch[1], kind: "import" });
      continue;
    }
    const importMatch = line.match(/^import\s+([A-Za-z_][A-Za-z0-9_.,\s]*)/);
    if (importMatch) {
      for (const part of importMatch[1].split(",")) {
        const mod = part.trim().split(/\s+as\s+/i)[0]?.trim();
        if (mod) {
          results.push({ specifier: mod, kind: "import" });
        }
      }
    }
  }
  return results;
};

export const parseGoImports = (source: string): readonly ParsedImport[] => {
  const clean = stripJsComments(source);
  const results: ParsedImport[] = [];
  const singlePattern = /^\s*import\s+(?:[A-Za-z0-9_.]+\s+)?"([^"\n]+)"/gm;
  let match: RegExpExecArray | null;
  while ((match = singlePattern.exec(clean)) !== null) {
    results.push({ specifier: match[1].trim(), kind: "import" });
  }
  const blockPattern = /\bimport\s*\(([\s\S]*?)\)/g;
  while ((match = blockPattern.exec(clean)) !== null) {
    const body = match[1];
    const linePattern = /"([^"\n]+)"/g;
    let inner: RegExpExecArray | null;
    while ((inner = linePattern.exec(body)) !== null) {
      results.push({ specifier: inner[1].trim(), kind: "import" });
    }
  }
  return results;
};

export const extractFileExports = (
  content: string,
  filePath: string,
): readonly string[] => {
  const found = new Set<string>();
  if (JS_TS_EXT_PATTERN.test(filePath)) {
    const clean = stripJsComments(content);
    const pattern =
      /\bexport\s+(?:default\s+)?(?:async\s+)?(?:function|const|let|var|class|interface|type|enum)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(clean)) !== null) {
      found.add(match[1]);
    }
  } else if (PYTHON_EXT_PATTERN.test(filePath)) {
    const pattern = /^(?:async\s+)?(?:def|class)\s+([A-Za-z][A-Za-z0-9_]*)/gm;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(content)) !== null) {
      found.add(match[1]);
    }
  } else if (GO_EXT_PATTERN.test(filePath)) {
    const pattern = /^func\s+(?:\([^)]+\)\s*)?([A-Z][A-Za-z0-9_]*)|^type\s+([A-Z][A-Za-z0-9_]*)/gm;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(content)) !== null) {
      const name = match[1] ?? match[2];
      if (name) found.add(name);
    }
  }
  return Array.from(found).slice(0, 12);
};

export const inferFileRoleTag = (
  filePath: string,
  isEntry: boolean,
): "Entry" | "Data" | "Policy" | "Config" | "Test" | "Module" => {
  const lower = filePath.toLowerCase();
  if (isEntry) return "Entry";
  if (/\.(?:test|spec)\.|_test\.go$|test_.*\.py$/.test(lower)) return "Test";
  if (/\.(?:sql|prisma|graphql)$|\/(?:db|schema|models|migrations)\//.test(lower)) {
    return "Data";
  }
  if (/policy|retry|auth|guard|validator|secret|filter/.test(lower)) {
    return "Policy";
  }
  if (/config|tsconfig|package\.json|next\.config|vite\.config|go\.mod|pyproject/.test(lower)) {
    return "Config";
  }
  return "Module";
};

interface ParsedImport {
  readonly specifier: string;
  readonly kind: "import" | "type_import" | "dynamic_import";
}

/**
 * Strips JS/TS comments while preserving string literals so import parsing
 * never triggers on commented-out code.
 */
const stripJsComments = (source: string): string => {
  let out = "";
  let i = 0;
  const len = source.length;

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    // String / template literal
    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < len) {
        const c = source[i];
        out += c;
        if (c === "\\" && i + 1 < len) {
          out += source[i + 1];
          i += 2;
          continue;
        }
        i += 1;
        if (c === quote) {
          break;
        }
      }
      continue;
    }

    // Line comment
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < len && source[i] !== "\n") {
        i += 1;
      }
      continue;
    }

    // Block comment
    if (ch === "/" && next === "*") {
      i += 2;
      while (i + 1 < len && !(source[i] === "*" && source[i + 1] === "/")) {
        i += 1;
      }
      i += 2;
      out += " ";
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
};

export const parseJsTsImports = (source: string): readonly ParsedImport[] => {
  const clean = stripJsComments(source);
  const results: ParsedImport[] = [];

  // Static import / export ... from "..."
  const staticPattern =
    /\b(?:import|export)\s+(type\s+)?(?:[\s\S]*?\s+from\s+)?["']([^"'\n]+)["']/g;
  let match: RegExpExecArray | null;
  while ((match = staticPattern.exec(clean)) !== null) {
    const fullMatch = match[0];
    // Skip `export` without `from`
    if (/^export\b/.test(fullMatch) && !/\bfrom\b/.test(fullMatch)) {
      continue;
    }
    const isType = Boolean(match[1]);
    const specifier = match[2].trim();
    if (specifier) {
      results.push({
        specifier,
        kind: isType ? "type_import" : "import",
      });
    }
  }

  // Dynamic import("...") and require("...")
  const dynamicPattern = /\b(?:import|require)\s*\(\s*["']([^"'\n]+)["']\s*\)/g;
  while ((match = dynamicPattern.exec(clean)) !== null) {
    const specifier = match[1].trim();
    if (specifier) {
      results.push({
        specifier,
        kind: "dynamic_import",
      });
    }
  }

  return results;
};

export const extractImportsForFile = (
  filePath: string,
  content: string,
): readonly ParsedImport[] => {
  if (JS_TS_EXT_PATTERN.test(filePath)) {
    return parseJsTsImports(content);
  }
  if (PYTHON_EXT_PATTERN.test(filePath)) {
    return parsePythonImports(content);
  }
  if (GO_EXT_PATTERN.test(filePath)) {
    return parseGoImports(content);
  }
  return [];
};

const parseGoModulePrefix = (files: readonly RepoFile[]): string | null => {
  const goMod = files.find((f) => /(?:^|\/)go\.mod$/i.test(f.path) && f.content);
  if (!goMod?.content) return null;
  const match = goMod.content.match(/^\s*module\s+([^\s]+)\s*$/m);
  return match ? match[1].trim().replace(/\/+$/, "") : null;
};

const parseNextNavigationTargets = (content: string): readonly string[] => {
  const routes = new Set<string>();
  const clean = stripJsComments(content);
  const hrefOrPushPattern =
    /(?:href\s*=\s*["'`]|router\.(?:push|replace)\s*\(\s*["'`])(\/[a-z0-9/_-]*)/gi;
  let match: RegExpExecArray | null;
  while ((match = hrefOrPushPattern.exec(clean)) !== null) {
    const routePath = match[1].split(/[?#]/)[0].replace(/\/+$/, "") || "/";
    routes.add(routePath);
  }
  return Array.from(routes);
};

const parseTsconfigPaths = (
  files: readonly RepoFile[],
): Map<string, readonly string[]> => {
  const aliasMap = new Map<string, readonly string[]>();
  const fileByNorm = new Map(
    files.map((f) => [normalizePosixPath(f.path), f]),
  );

  const loadConfig = (configPath: string, visited: Set<string>) => {
    const norm = normalizePosixPath(configPath);
    if (visited.has(norm)) return;
    visited.add(norm);

    const file = fileByNorm.get(norm);
    if (!file?.content) return;

    try {
      const withoutComments = stripJsComments(file.content).replace(
        /,\s*([}\]])/g,
        "$1",
      );
      const parsed = JSON.parse(withoutComments) as {
        extends?: string;
        compilerOptions?: {
          baseUrl?: string;
          paths?: Record<string, string[]>;
        };
      };

      // Load extended parent tsconfig first so child overrides parent
      if (parsed.extends && parsed.extends.startsWith(".")) {
        const dir = norm.includes("/") ? norm.slice(0, norm.lastIndexOf("/")) : "";
        const parentRaw = dir ? `${dir}/${parsed.extends}` : parsed.extends;
        const parentPath = parentRaw.endsWith(".json")
          ? parentRaw
          : `${parentRaw}.json`;
        loadConfig(parentPath, visited);
      }

      const baseUrl = (parsed.compilerOptions?.baseUrl ?? ".")
        .replace(/^\.\//, "")
        .replace(/\/+$/, "");
      const paths = parsed.compilerOptions?.paths ?? {};

      for (const [alias, targets] of Object.entries(paths)) {
        if (!Array.isArray(targets)) continue;
        const normalizedTargets = targets.map((t) => {
          const cleanTarget = t.replace(/^\.\//, "");
          return baseUrl && baseUrl !== "."
            ? `${baseUrl}/${cleanTarget}`
            : cleanTarget;
        });
        aliasMap.set(alias, normalizedTargets);
      }
    } catch {
      // Ignore invalid JSON
    }
  };

  const primaryTsconfig = files.find((f) =>
    /(?:^|\/)tsconfig(?:\.base)?\.json$/i.test(f.path),
  );
  if (primaryTsconfig) {
    loadConfig(primaryTsconfig.path, new Set());
  }

  // Default `@/*` -> `src/*` fallback when tsconfig is absent or unscanned
  if (!aliasMap.has("@/*")) {
    aliasMap.set("@/*", ["src/*"]);
  }

  return aliasMap;
};

const parseWorkspacePackages = (
  files: readonly RepoFile[],
): Map<string, string> => {
  const pkgMap = new Map<string, string>();
  for (const file of files) {
    if (!/(?:^|\/)package\.json$/i.test(file.path) || !file.content) {
      continue;
    }
    try {
      const parsed = JSON.parse(file.content) as { name?: string };
      if (parsed.name && file.path.includes("/")) {
        const dir = file.path.replace(/\/package\.json$/i, "");
        pkgMap.set(parsed.name, dir);
      }
    } catch {
      // Ignore invalid package.json
    }
  }
  return pkgMap;
};

const normalizePosixPath = (raw: string): string => {
  const parts = raw.replace(/\\/g, "/").split("/");
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return stack.join("/");
};

const resolveCandidateInScanned = (
  basePath: string,
  scannedSet: Set<string>,
): string | null => {
  const normalized = normalizePosixPath(basePath);
  if (scannedSet.has(normalized)) {
    return normalized;
  }

  // ESM TypeScript: .js/.mjs/.cjs -> .ts/.tsx/.mts/.cts
  const withoutJsExt = normalized.replace(/\.(?:[cm]?js)$/i, "");
  const tryExtensions = [
    ".ts",
    ".tsx",
    ".mts",
    ".cts",
    ".js",
    ".jsx",
    ".mjs",
    ".cjs",
  ];
  for (const ext of tryExtensions) {
    if (scannedSet.has(`${withoutJsExt}${ext}`)) {
      return `${withoutJsExt}${ext}`;
    }
  }

  // Index barrels
  for (const ext of tryExtensions) {
    if (scannedSet.has(`${normalized}/index${ext}`)) {
      return `${normalized}/index${ext}`;
    }
  }

  return null;
};

const SCHEMA_FILE_PATTERN = /\.(?:sql|prisma)$/i;

/**
 * Extracts table/model names strictly from real SQL or Prisma schema files.
 */
const extractSchemaDefinedTables = (
  filePath: string,
  content: string,
): readonly string[] => {
  const tables = new Set<string>();
  const ignore = new Set([
    "select",
    "where",
    "values",
    "set",
    "table",
    "index",
    "only",
    "if",
    "not",
    "exists",
  ]);

  if (/\.prisma$/i.test(filePath)) {
    const prismaModelPattern = /^\s*model\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{/gm;
    let match: RegExpExecArray | null;
    while ((match = prismaModelPattern.exec(content)) !== null) {
      tables.add(match[1].toLowerCase());
    }
    return Array.from(tables);
  }

  if (/\.sql$/i.test(filePath)) {
    const sqlPattern =
      /\b(?:CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?|FROM|INTO|UPDATE|JOIN)\s+(?:[a-z_][a-z0-9_]*\.)?["'`]?([a-z_][a-z0-9_]*)["'`]?/gi;
    let match: RegExpExecArray | null;
    while ((match = sqlPattern.exec(content)) !== null) {
      const table = match[1].toLowerCase();
      if (table.length >= 2 && !ignore.has(table)) {
        tables.add(table);
      }
    }
  }

  return Array.from(tables);
};

/**
 * Checks which schema-defined tables a JS/TS file actually queries via SQL
 * (SELECT/INSERT/UPDATE/DELETE/JOIN), ignoring JS/TS `import ... from "..."` statements.
 */
const extractReferencedSchemaTables = (
  content: string,
  knownTables: ReadonlySet<string>,
): readonly string[] => {
  if (knownTables.size === 0) {
    return [];
  }
  // Remove JS/TS import/export-from lines so `import ... from "next"` never matches
  const withoutImports = stripJsComments(content).replace(
    /\b(?:import|export)\s+[\s\S]*?\bfrom\s+["'][^"'\n]+["']\s*;?/g,
    "",
  );
  const matched = new Set<string>();
  const sqlQueryPattern =
    /\b(?:SELECT\s+[\s\S]{0,160}?\bFROM|INSERT\s+INTO|UPDATE|DELETE\s+FROM|JOIN)\s+(?:[a-z_][a-z0-9_]*\.)?["'`]?([a-z_][a-z0-9_]*)["'`]?/gi;
  let match: RegExpExecArray | null;
  while ((match = sqlQueryPattern.exec(withoutImports)) !== null) {
    const table = match[1].toLowerCase();
    if (knownTables.has(table)) {
      matched.add(table);
    }
  }
  return Array.from(matched);
};

const getPackageGroup = (filePath: string): string | undefined => {
  const match = filePath.match(/^(?:packages|apps)\/([^/]+)\//i);
  return match ? match[1] : undefined;
};

const detectCycles = (
  nodeIds: readonly string[],
  edges: readonly FileMapEdge[],
): { cycles: string[][]; cycleEdgeIds: Set<string>; cycleNodeIds: Set<string> } => {
  const adj = new Map<string, FileMapEdge[]>();
  for (const id of nodeIds) {
    adj.set(id, []);
  }
  for (const edge of edges) {
    if (edge.kind === "shares_table") continue;
    adj.get(edge.source)?.push(edge);
  }

  const state = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  const stack: string[] = [];
  const cycles: string[][] = [];
  const cycleEdgeIds = new Set<string>();
  const cycleNodeIds = new Set<string>();

  const dfs = (u: string) => {
    state.set(u, 1);
    stack.push(u);

    for (const edge of adj.get(u) ?? []) {
      const v = edge.target;
      const vState = state.get(v) ?? 0;
      if (vState === 1) {
        const startIdx = stack.indexOf(v);
        if (startIdx >= 0) {
          const cycle = [...stack.slice(startIdx), v];
          cycles.push(cycle);
          cycleEdgeIds.add(edge.id);
          cycle.forEach((n) => cycleNodeIds.add(n));
        }
      } else if (vState === 0) {
        dfs(v);
      }
    }

    stack.pop();
    state.set(u, 2);
  };

  for (const id of nodeIds) {
    if ((state.get(id) ?? 0) === 0) {
      dfs(id);
    }
  }

  return { cycles, cycleEdgeIds, cycleNodeIds };
};

/**
 * Builds a static File Map from scanned JS/TS, Python, Go (and SQL/Prisma) repository files,
 * resolving imports against the full Git tree (`allTreePaths`) with zero extra API calls
 * and emitting Next.js framework (`layout -> page`) and navigation (`href`/`router.push`) edges.
 * Returns null if the repo contains no supported code files so the UI hides the File Map tab.
 */
export const buildFileMap = (
  files: readonly RepoFile[],
  allTreePaths?: readonly string[],
): FileMapGraph | null => {
  const codeFiles = files.filter((f) => SUPPORTED_CODE_EXT_PATTERN.test(f.path));
  const jsTsFiles = files.filter((f) => JS_TS_EXT_PATTERN.test(f.path));
  const pythonFiles = files.filter((f) => PYTHON_EXT_PATTERN.test(f.path));
  const goFiles = files.filter((f) => GO_EXT_PATTERN.test(f.path));
  if (codeFiles.length === 0) {
    return null;
  }

  const scannedSet = new Set(files.map((f) => normalizePosixPath(f.path)));
  const fullTreeSet = new Set<string>([
    ...scannedSet,
    ...(allTreePaths ?? []).map(normalizePosixPath),
  ]);
  const aliasMap = parseTsconfigPaths(files);
  const workspacePackages = parseWorkspacePackages(files);
  const goModulePrefix = parseGoModulePrefix(files);

  const resolveInScannedOrTree = (
    rawCandidate: string,
  ): { readonly path: string; readonly isUnscanned: boolean } | null => {
    const inScanned = resolveCandidateInScanned(rawCandidate, scannedSet);
    if (inScanned) {
      return { path: inScanned, isUnscanned: false };
    }
    const inTree = resolveCandidateInScanned(rawCandidate, fullTreeSet);
    if (inTree) {
      return { path: inTree, isUnscanned: true };
    }
    return null;
  };

  const rawEdges: FileMapEdge[] = [];
  const unscannedPaths = new Set<string>();
  const edgeSeen = new Set<string>();

  const addEdge = (
    source: string,
    target: string,
    kind: FileMapEdgeKind,
    label?: string,
  ) => {
    if (source === target) return;
    const dedupe = `${source}::${target}::${kind}`;
    if (edgeSeen.has(dedupe)) return;
    edgeSeen.add(dedupe);
    rawEdges.push({
      id: `fm-${rawEdges.length + 1}`,
      source,
      target,
      kind,
      ...(label ? { label } : {}),
      isCycle: false,
    });
  };

  for (const file of jsTsFiles) {
    const parsedImports =
      file.extractedImports ??
      (file.content ? parseJsTsImports(file.content) : []);
    if (parsedImports.length === 0) continue;
    const sourcePath = normalizePosixPath(file.path);
    const sourceDir = sourcePath.includes("/")
      ? sourcePath.slice(0, sourcePath.lastIndexOf("/"))
      : "";

    for (const imp of parsedImports) {
      let resolved: { readonly path: string; readonly isUnscanned: boolean } | null =
        null;
      let isLocalCandidate = false;
      let fallbackUnscanned: string | null = null;

      if (imp.specifier.startsWith(".")) {
        isLocalCandidate = true;
        const rawTarget = sourceDir
          ? `${sourceDir}/${imp.specifier}`
          : imp.specifier;
        resolved = resolveInScannedOrTree(rawTarget);
        if (!resolved) {
          fallbackUnscanned = normalizePosixPath(rawTarget);
        }
      } else {
        // Check tsconfig path aliases (including extends & default @/* -> src/*)
        for (const [aliasPattern, targets] of aliasMap.entries()) {
          if (aliasPattern.endsWith("/*")) {
            const prefix = aliasPattern.slice(0, -1);
            if (imp.specifier.startsWith(prefix)) {
              isLocalCandidate = true;
              const remainder = imp.specifier.slice(prefix.length);
              for (const t of targets) {
                const candidate = t.replace(/\*$/, remainder);
                const hit = resolveInScannedOrTree(candidate);
                if (hit) {
                  resolved = hit;
                  break;
                }
                fallbackUnscanned = normalizePosixPath(candidate);
              }
              break;
            }
          } else if (imp.specifier === aliasPattern) {
            isLocalCandidate = true;
            for (const t of targets) {
              const hit = resolveInScannedOrTree(t);
              if (hit) {
                resolved = hit;
                break;
              }
              fallbackUnscanned = normalizePosixPath(t);
            }
            break;
          }
        }

        // Check workspace packages
        if (!resolved) {
          for (const [pkgName, pkgDir] of workspacePackages.entries()) {
            if (
              imp.specifier === pkgName ||
              imp.specifier.startsWith(`${pkgName}/`)
            ) {
              isLocalCandidate = true;
              const sub =
                imp.specifier === pkgName
                  ? `${pkgDir}/src/index`
                  : `${pkgDir}/${imp.specifier.slice(pkgName.length + 1)}`;
              resolved = resolveInScannedOrTree(sub);
              if (!resolved) {
                fallbackUnscanned = normalizePosixPath(sub);
              }
              break;
            }
          }
        }
      }

      if (resolved) {
        if (resolved.isUnscanned) {
          unscannedPaths.add(resolved.path);
        }
        addEdge(
          sourcePath,
          resolved.path,
          imp.kind,
          imp.kind === "type_import"
            ? "type"
            : imp.kind === "dynamic_import"
              ? "dynamic"
              : undefined,
        );
      } else if (isLocalCandidate && fallbackUnscanned) {
        unscannedPaths.add(fallbackUnscanned);
        addEdge(
          sourcePath,
          fallbackUnscanned,
          imp.kind,
          imp.kind === "type_import" ? "type" : undefined,
        );
      }
    }
  }

  // Next.js framework edges: layout -> page & href/router.push -> page
  const appPageByRoute = new Map<string, string>();
  const appLayoutPaths: string[] = [];
  for (const treePath of fullTreeSet) {
    const pageMatch = treePath.match(/^(?:src\/)?app(?:\/(.*))?\/page\.[jt]sx?$/i) ??
      treePath.match(/^(?:src\/)?app\/page\.[jt]sx?$/i);
    if (pageMatch) {
      const subRoute = pageMatch[1]
        ? `/${pageMatch[1]
            .split("/")
            .filter((seg) => !seg.startsWith("(") && !seg.endsWith(")"))
            .join("/")}`
        : "/";
      appPageByRoute.set(subRoute || "/", treePath);
    }
    if (/^(?:src\/)?app(?:\/.*)?\/layout\.[jt]sx?$/i.test(treePath)) {
      appLayoutPaths.push(treePath);
    }
  }

  for (const layoutPath of appLayoutPaths) {
    if (!scannedSet.has(layoutPath)) continue;
    const layoutDir = layoutPath.slice(0, layoutPath.lastIndexOf("/"));
    for (const pagePath of appPageByRoute.values()) {
      if (pagePath.startsWith(`${layoutDir}/`)) {
        if (!scannedSet.has(pagePath)) {
          unscannedPaths.add(pagePath);
        }
        addEdge(layoutPath, pagePath, "framework", "framework");
      }
    }
  }

  if (appPageByRoute.size > 0) {
    for (const file of jsTsFiles) {
      if (!file.content) continue;
      const sourcePath = normalizePosixPath(file.path);
      for (const route of parseNextNavigationTargets(file.content)) {
        const targetPage = appPageByRoute.get(route);
        if (targetPage && targetPage !== sourcePath) {
          if (!scannedSet.has(targetPage)) {
            unscannedPaths.add(targetPage);
          }
          addEdge(sourcePath, targetPage, "navigates", "navigates");
        }
      }
    }
  }

  // Python local imports (relative dots, src/ roots, __init__.py against full tree)
  for (const file of pythonFiles) {
    const parsedImports =
      file.extractedImports ??
      (file.content ? parsePythonImports(file.content) : []);
    if (parsedImports.length === 0) continue;
    const sourcePath = normalizePosixPath(file.path);
    const sourceDir = sourcePath.includes("/")
      ? sourcePath.slice(0, sourcePath.lastIndexOf("/"))
      : "";
    for (const imp of parsedImports) {
      const spec = imp.specifier;
      const candidateBases: string[] = [];
      if (spec.startsWith(".")) {
        const leadingDots = spec.match(/^\.+/)?.[0].length ?? 1;
        const remainder = spec.slice(leadingDots).replace(/\./g, "/");
        const upLevels = "../".repeat(Math.max(0, leadingDots - 1));
        candidateBases.push(
          sourceDir ? `${sourceDir}/${upLevels}${remainder}` : remainder,
        );
      } else {
        const modPath = spec.replace(/\./g, "/");
        candidateBases.push(modPath, `src/${modPath}`);
      }

      for (const base of candidateBases) {
        const normBase = normalizePosixPath(base);
        const candidates = [`${normBase}.py`, `${normBase}/__init__.py`];
        const hit =
          candidates.find((c) => scannedSet.has(c)) ??
          candidates.find((c) => fullTreeSet.has(c)) ??
          null;
        if (hit) {
          if (!scannedSet.has(hit)) {
            unscannedPaths.add(hit);
          }
          addEdge(sourcePath, hit, "import");
          break;
        }
      }
    }
  }

  // Go local imports (strip go.mod module prefix and match package level in full tree)
  for (const file of goFiles) {
    const parsedImports =
      file.extractedImports ??
      (file.content ? parseGoImports(file.content) : []);
    if (parsedImports.length === 0) continue;
    const sourcePath = normalizePosixPath(file.path);
    for (const imp of parsedImports) {
      let pkgPath = imp.specifier;
      if (goModulePrefix && pkgPath.startsWith(`${goModulePrefix}/`)) {
        pkgPath = pkgPath.slice(goModulePrefix.length + 1);
      }
      for (const candidate of fullTreeSet) {
        if (!GO_EXT_PATTERN.test(candidate) || candidate === sourcePath) {
          continue;
        }
        const candDir = candidate.includes("/")
          ? candidate.slice(0, candidate.lastIndexOf("/"))
          : "";
        if (candDir && (pkgPath === candDir || pkgPath.endsWith(`/${candDir}`))) {
          if (!scannedSet.has(candidate)) {
            unscannedPaths.add(candidate);
          }
          addEdge(sourcePath, candidate, "import");
          break;
        }
      }
    }
  }

  // Detect shared SQL/Prisma tables ONLY when real schema files define them
  const schemaFiles = files.filter(
    (f) => SCHEMA_FILE_PATTERN.test(f.path) && Boolean(f.content),
  );
  const tableToFiles = new Map<string, string[]>();
  const knownSchemaTables = new Set<string>();

  for (const schemaFile of schemaFiles) {
    const norm = normalizePosixPath(schemaFile.path);
    const tables = extractSchemaDefinedTables(
      schemaFile.path,
      schemaFile.content ?? "",
    );
    for (const table of tables) {
      knownSchemaTables.add(table);
      const list = tableToFiles.get(table) ?? [];
      if (!list.includes(norm)) {
        list.push(norm);
      }
      tableToFiles.set(table, list);
    }
  }

  if (knownSchemaTables.size > 0) {
    for (const codeFile of jsTsFiles) {
      if (!codeFile.content) continue;
      const norm = normalizePosixPath(codeFile.path);
      const referenced = extractReferencedSchemaTables(
        codeFile.content,
        knownSchemaTables,
      );
      for (const table of referenced) {
        const list = tableToFiles.get(table) ?? [];
        if (!list.includes(norm)) {
          list.push(norm);
        }
        tableToFiles.set(table, list);
      }
    }
  }

  let hasTableLinks = false;
  for (const [table, members] of tableToFiles.entries()) {
    if (members.length < 2) continue;
    const schemaFile =
      members.find((m) => SCHEMA_FILE_PATTERN.test(m)) ?? members[0];
    for (const member of members) {
      if (member === schemaFile) continue;
      hasTableLinks = true;
      addEdge(member, schemaFile, "shares_table", `shares table: ${table}`);
    }
  }

  const allPaths = new Set<string>([
    ...codeFiles.map((f) => normalizePosixPath(f.path)),
    ...unscannedPaths,
  ]);
  for (const edge of rawEdges) {
    allPaths.add(edge.source);
    allPaths.add(edge.target);
  }

  const degreeMap = new Map<string, number>();
  for (const p of allPaths) degreeMap.set(p, 0);
  for (const edge of rawEdges) {
    degreeMap.set(edge.source, (degreeMap.get(edge.source) ?? 0) + 1);
    degreeMap.set(edge.target, (degreeMap.get(edge.target) ?? 0) + 1);
  }

  // Rank by entry point first, then connection degree, then scanned before unscanned
  const rankedPaths = Array.from(allPaths).sort((a, b) => {
    const aUnscanned = unscannedPaths.has(a) ? 1 : 0;
    const bUnscanned = unscannedPaths.has(b) ? 1 : 0;
    if (aUnscanned !== bUnscanned) return aUnscanned - bUnscanned;

    const aEntry = ENTRY_FILE_PATTERN.test(a) ? 1 : 0;
    const bEntry = ENTRY_FILE_PATTERN.test(b) ? 1 : 0;
    if (aEntry !== bEntry) return bEntry - aEntry;

    const degDiff = (degreeMap.get(b) ?? 0) - (degreeMap.get(a) ?? 0);
    if (degDiff !== 0) return degDiff;

    return a.localeCompare(b);
  });

  const overflowCount = Math.max(0, rankedPaths.length - MAX_FILE_MAP_NODES);
  const keptPaths = rankedPaths.slice(0, MAX_FILE_MAP_NODES);
  const keptSet = new Set(keptPaths);

  const keptEdges = rawEdges.filter(
    (e) => keptSet.has(e.source) && keptSet.has(e.target),
  );

  const { cycles, cycleEdgeIds, cycleNodeIds } = detectCycles(
    keptPaths,
    keptEdges,
  );

  const finalEdges: FileMapEdge[] = keptEdges.map((edge) =>
    cycleEdgeIds.has(edge.id) ? { ...edge, isCycle: true } : edge,
  );

  const packageGroups = new Set<string>();
  const finalNodes: FileMapNode[] = keptPaths.map((p) => {
    const pkg = getPackageGroup(p);
    if (pkg) packageGroups.add(pkg);
    const label = p.includes("/") ? p.slice(p.lastIndexOf("/") + 1) : p;
    return {
      id: p,
      path: p,
      label,
      ...(pkg ? { packageGroup: pkg } : {}),
      isEntry: ENTRY_FILE_PATTERN.test(p),
      isUnscanned: unscannedPaths.has(p),
      isInCycle: cycleNodeIds.has(p),
      degree: degreeMap.get(p) ?? 0,
    };
  });

  return {
    nodes: finalNodes,
    edges: finalEdges,
    cycles,
    overflowCount,
    hasTableLinks,
    isMonorepo: packageGroups.size > 0,
  };
};
