import {
  buildFileMap,
  extractFileExports,
  inferFileRoleTag,
} from "@/lib/github/fileMap.github";
import type { FileMapGraph } from "@/lib/github/fileMap.github";
import { layoutExplorerGraph } from "./explorerLayout.utils";
import type { RawLayoutEdge, RawLayoutNode } from "./explorerLayout.utils";
import {
  computeDuplicateBasenamePrefixes,
  formatPathTail,
} from "./MiddleTruncate";
import type {
  ExplorerAdapterOutput,
  ExplorerCrossLink,
  ExplorerInputData,
  ExplorerNodeDetail,
  ExplorerStep,
  ExplorerViewOptions,
} from "./explorer.types";

const getFolderGroup = (filePath: string): string => {
  const parts = filePath.split("/");
  if (parts.length <= 1) return "root";
  if (parts.length === 2) return parts[0];
  return `${parts[0]}/${parts[1]}`;
};

const getLayerGroup = (
  filePath: string,
  roleTag: string,
): "Entry & Routes" | "Core Logic" | "Data & Schema" | "Config & Support" => {
  if (roleTag === "Entry") return "Entry & Routes";
  if (roleTag === "Data") return "Data & Schema";
  if (roleTag === "Config" || roleTag === "Test") return "Config & Support";
  if (/\/(?:view|components|ui)\//i.test(filePath)) return "Entry & Routes";
  return "Core Logic";
};

const buildGitHubFileUrl = (
  repoUrl?: string,
  commitSha?: string,
  defaultBranch?: string,
  fileRef?: string,
): string | undefined => {
  if (!repoUrl || !fileRef) return undefined;
  const ref = commitSha || defaultBranch || "main";
  const cleanUrl = repoUrl.replace(/\/+$/, "");
  const cleanPath = fileRef.replace(/^\/+/, "");
  return `${cleanUrl}/blob/${encodeURIComponent(ref)}/${cleanPath}`;
};

const exportFileMapAsMermaid = (fileMap: FileMapGraph): string => {
  const safeId = (id: string) => id.replace(/[^a-zA-Z0-9_]/g, "_");
  const lines = ["flowchart LR"];
  for (const node of fileMap.nodes) {
    lines.push(`  ${safeId(node.id)}["${node.label}"]`);
  }
  for (const edge of fileMap.edges) {
    const arrow = edge.kind === "shares_table" ? "-.->" : "-->";
    const label = edge.label ? `|${edge.label.replace(/\|/g, "/")}|` : "";
    lines.push(`  ${safeId(edge.source)} ${arrow}${label} ${safeId(edge.target)}`);
  }
  return lines.join("\n");
};

export const buildFileMapAdapter = (
  input: ExplorerInputData,
  options: ExplorerViewOptions,
  flowStepByFileRef: ReadonlyMap<
    string,
    { readonly stepNumber: number; readonly nodeId: string; readonly nodeTitle: string }
  >,
): ExplorerAdapterOutput | null => {
  const repoFiles = input.repoFiles ?? [];
  const fileMap = buildFileMap(repoFiles, input.allTreePaths);
  if (!fileMap) {
    return null;
  }

  const fileByPath = new Map(repoFiles.map((f) => [f.path, f]));
  const readFirstByPath = new Map(
    (input.readFirst ?? []).map((entry) => [entry.path, entry]),
  );

  // Fan-in count per node (number of incoming import edges)
  const fanInMap = new Map<string, number>();
  const importsByNode = new Map<string, string[]>();
  const importedByNode = new Map<string, string[]>();

  for (const node of fileMap.nodes) {
    fanInMap.set(node.id, 0);
    importsByNode.set(node.id, []);
    importedByNode.set(node.id, []);
  }
  for (const edge of fileMap.edges) {
    if (edge.kind !== "shares_table") {
      fanInMap.set(edge.target, (fanInMap.get(edge.target) ?? 0) + 1);
      importsByNode.get(edge.source)?.push(edge.target);
      importedByNode.get(edge.target)?.push(edge.source);
    }
  }

  // Rank by fan-in for "Most imported" lens
  const fanInRankById = new Map<string, number>();
  if (options.mostImportedLens) {
    const ranked = [...fileMap.nodes]
      .filter((n) => (fanInMap.get(n.id) ?? 0) > 0)
      .sort((a, b) => (fanInMap.get(b.id) ?? 0) - (fanInMap.get(a.id) ?? 0));
    ranked.forEach((n, idx) => fanInRankById.set(n.id, idx + 1));
  }

  // Flat "Files and roles" list is an explicit View menu toggle (never auto-downgraded)
  if (options.fileMapListView) {
    return {
      id: "file_map",
      label: "File Map",
      stepBarLabel: "Reading path",
      nodes: [],
      edges: [],
      groups: [],
      steps: [],
      nodeDetails: {},
      legend: [],
      modes: {
        supportsReadingLevel: false,
        supportsFailurePaths: false,
        supportsGroupBy: true,
        supportsMostImported: true,
        supportsOrderCheck: false,
      },
      mermaidSource: exportFileMapAsMermaid(fileMap),
      overflowCount: fileMap.overflowCount,
      cycleCount: fileMap.cycles.length,
      fallbackList: {
        heading: "Files and roles",
        explanation:
          "Flat list view of the scanned repository modules and their inferred roles. Switch back to Graph view in the View menu anytime.",
        items: fileMap.nodes.map((node) => {
          const matched = fileByPath.get(node.path);
          const role = inferFileRoleTag(node.path, node.isEntry);
          return {
            id: node.id,
            title: node.label,
            subtitle: node.path,
            detail:
              matched?.signalReason ??
              (node.isUnscanned
                ? "Referenced locally but outside the scanned budget."
                : "Repository source file."),
            badge: role,
            fileRef: node.path,
          };
        }),
      },
    };
  }

  const visibleFileNodes = options.showNotScanned
    ? fileMap.nodes
    : fileMap.nodes.filter((n) => !n.isUnscanned);
  const visibleNodeIdSet = new Set(visibleFileNodes.map((n) => n.id));
  const duplicatePrefixes = computeDuplicateBasenamePrefixes(
    visibleFileNodes.map((n) => n.path),
  );

  // Place truly isolated files (degree === 0) into an "Unconnected" tray
  const rawLayoutNodes: RawLayoutNode[] = visibleFileNodes.map((node) => {
    const roleTag = inferFileRoleTag(node.path, node.isEntry);
    const groupLabel =
      node.degree === 0
        ? "Unconnected"
        : options.groupBy === "layer"
          ? getLayerGroup(node.path, roleTag)
          : getFolderGroup(node.path);
    const titlePrefix = duplicatePrefixes.get(node.path) || undefined;
    return {
      id: node.id,
      title: node.label,
      titlePrefix,
      subtitle: formatPathTail(node.path) || node.path,
      groupId: groupLabel,
      groupLabel,
      groupTone: "neutral",
      groupIconKey: "folder",
      iconKey: "file",
      roleTag,
      fanInCount: fanInMap.get(node.id) ?? 0,
      rankBadge: fanInRankById.get(node.id),
      nodeState: node.isUnscanned ? "not_scanned" : "found_in_code",
      isEntry: node.isEntry,
      isCycle: node.isInCycle,
      isUnscanned: node.isUnscanned,
      filePath: node.path,
    };
  });

  // Unnumbered File Map edges — no resting canvas text clutter (hover tooltip explains kind)
  const rawLayoutEdges: RawLayoutEdge[] = fileMap.edges
    .filter(
      (edge) =>
        visibleNodeIdSet.has(edge.source) && visibleNodeIdSet.has(edge.target),
    )
    .map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      kind: edge.kind,
      label: edge.label,
      isCycle: edge.isCycle,
      alwaysShowVerb: false,
    }));

  const uniqueConnectedGroups = Array.from(
    new Set(
      rawLayoutNodes
        .map((n) => n.groupId)
        .filter((gid) => gid !== "Unconnected"),
    ),
  );
  const groupOrder =
    options.groupBy === "layer"
      ? [
          "Entry & Routes",
          "Core Logic",
          "Data & Schema",
          "Config & Support",
          "Unconnected",
        ]
      : [...uniqueConnectedGroups, "Unconnected"];

  const { nodes, edges, groups } = layoutExplorerGraph(
    rawLayoutNodes,
    rawLayoutEdges,
    groupOrder,
  );

  // Build "Reading path" steps from notes.readFirst (or fallback to entry + fan-in order)
  const nodeIdSet = new Set(nodes.map((n) => n.id));
  const orderedReadingIds: string[] = [];
  for (const rf of input.readFirst ?? []) {
    if (nodeIdSet.has(rf.path) && !orderedReadingIds.includes(rf.path)) {
      orderedReadingIds.push(rf.path);
    }
  }
  for (const node of fileMap.nodes) {
    if (orderedReadingIds.length >= 8) break;
    if (!node.isUnscanned && !orderedReadingIds.includes(node.id)) {
      orderedReadingIds.push(node.id);
    }
  }

  const steps: ExplorerStep[] = orderedReadingIds.map((path, idx) => {
    const matched = fileByPath.get(path);
    const rf = readFirstByPath.get(path);
    const label = path.includes("/") ? path.slice(path.lastIndexOf("/") + 1) : path;
    const summary =
      rf?.why ??
      matched?.signalReason ??
      "Key file in the scanned dependency graph.";
    return {
      id: `fm-read-${idx + 1}`,
      index: idx,
      title: label,
      plain: summary,
      technical: `${path} — ${summary}`,
      nodeId: path,
      linkedFilePath: path,
    };
  });

  const nodeDetails: Record<string, ExplorerNodeDetail> = {};
  for (const node of fileMap.nodes) {
    const matched = fileByPath.get(node.path);
    const rf = readFirstByPath.get(node.path);
    const flowLink = flowStepByFileRef.get(node.path);
    const crossLinks: ExplorerCrossLink[] = flowLink
      ? [
          {
            targetAdapter: "request_flow",
            targetNodeId: flowLink.nodeId,
            label: `Used in step ${flowLink.stepNumber} · ${flowLink.nodeTitle}`,
          },
        ]
      : [];

    const snippetLines = matched?.content
      ? matched.content
          .split(/\r?\n/)
          .slice(0, 18)
          .map((line, i) => `${String(i + 1).padStart(2, " ")} | ${line}`)
          .join("\n")
      : undefined;

    nodeDetails[node.id] = {
      id: node.id,
      title: node.label,
      subtitle: node.path,
      summary:
        matched?.signalReason ??
        (node.isUnscanned
          ? "Local import referenced by scanned files (not fetched in this budget)."
          : "Source module in this repository."),
      explanation:
        rf?.why ??
        matched?.signalReason ??
        "Inspect exports and imports below to see how this module connects to the rest of the codebase.",
      whyReadFirst: rf?.why,
      codeSnippet: snippetLines,
      fileRef: node.path,
      tag: node.isUnscanned ? "inferred" : "found_in_code",
      exportsList: matched?.content
        ? extractFileExports(matched.content, node.path)
        : undefined,
      importsList: importsByNode.get(node.id) ?? [],
      importedByList: importedByNode.get(node.id) ?? [],
      githubUrl: buildGitHubFileUrl(
        input.repoUrl,
        input.commitSha,
        input.defaultBranch,
        node.path,
      ),
      crossLinks: crossLinks.length > 0 ? crossLinks : undefined,
    };
  }

  return {
    id: "file_map",
    label: "File Map",
    stepBarLabel: "Reading path",
    nodes,
    edges,
    groups,
    steps,
    nodeDetails,
    legend: [
      { id: "import", label: "Import", style: "solid" },
      ...(fileMap.hasTableLinks
        ? [{ id: "table", label: "Shares SQL table", style: "dashed-neutral" as const }]
        : []),
      ...(fileMap.cycles.length > 0
        ? [{ id: "cycle", label: "Circular import", style: "dashed-amber" as const }]
        : []),
    ],
    modes: {
      supportsReadingLevel: false,
      supportsFailurePaths: false,
      supportsGroupBy: true,
      supportsMostImported: true,
      supportsOrderCheck: false,
    },
    mermaidSource: exportFileMapAsMermaid(fileMap),
    overflowCount: fileMap.overflowCount,
    cycleCount: fileMap.cycles.length,
  };
};
