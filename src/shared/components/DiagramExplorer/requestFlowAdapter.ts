import {
  exportGraphAsMermaid,
  extractJobLifecycle,
  getNodeLane,
  normalizeDataFlowStories,
} from "@/shared/components/DataFlowDiagram/dataFlowLayout.utils";
import type { DataFlowLane } from "@/shared/components/DataFlowDiagram/dataFlowLayout.utils";
import type { DataFlowNodeKind } from "@/lib/types/notes.types";
import { layoutExplorerGraph } from "./explorerLayout.utils";
import type { RawLayoutEdge, RawLayoutNode } from "./explorerLayout.utils";
import type {
  ExplorerAdapterOutput,
  ExplorerEdgeKind,
  ExplorerIconKey,
  ExplorerInputData,
  ExplorerNodeDetail,
  ExplorerStep,
  ExplorerTone,
  ExplorerViewOptions,
} from "./explorer.types";

const LEGACY_LANE_ORDER: readonly DataFlowLane[] = [
  "Browser UI",
  "API",
  "Postgres",
  "Datastore",
  "Worker",
  "External API",
];

const LEGACY_LANE_META: Record<
  DataFlowLane,
  { readonly tone: ExplorerTone; readonly iconKey: ExplorerIconKey }
> = {
  "Browser UI": { tone: "blue", iconKey: "client" },
  API: { tone: "blue", iconKey: "api" },
  Postgres: { tone: "emerald", iconKey: "database" },
  Datastore: { tone: "emerald", iconKey: "database" },
  Worker: { tone: "amber", iconKey: "worker" },
  "External API": { tone: "violet", iconKey: "service" },
};

const DYNAMIC_TONE_CYCLE: readonly ExplorerTone[] = [
  "blue",
  "emerald",
  "amber",
  "violet",
  "neutral",
];

const mapNodeKindToIcon = (kind?: DataFlowNodeKind): ExplorerIconKey => {
  switch (kind) {
    case "actor":
    case "ui":
    case "client":
      return "client";
    case "store":
    case "database":
      return "database";
    case "external":
    case "service":
      return "service";
    case "worker":
      return "worker";
    case "queue":
      return "queue";
    case "retry":
      return "retry";
    case "logic":
    case "api":
    default:
      return "api";
  }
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

const normalizeScannedPath = (value: string): string =>
  value.trim().replace(/^\.\/+/, "").replace(/^\/+/, "");

const resolveNodeFileRef = (
  rawFileRef: string | undefined,
  scannedPaths: readonly string[],
): string | undefined => {
  if (!rawFileRef) return undefined;
  const trimmed = rawFileRef.trim();
  if (!trimmed) return undefined;

  if (scannedPaths.length === 0) {
    return normalizeScannedPath(trimmed);
  }

  // Handle stringified numeric index if passed through
  if (/^\d+$/.test(trimmed)) {
    const idx = Number(trimmed);
    if (Number.isInteger(idx) && idx >= 0 && idx < scannedPaths.length) {
      return scannedPaths[idx];
    }
    return undefined;
  }

  const normalized = normalizeScannedPath(trimmed);
  const exact = scannedPaths.find((p) => normalizeScannedPath(p) === normalized);
  if (exact) return exact;

  const lower = normalized.toLowerCase();
  const ci = scannedPaths.find(
    (p) => normalizeScannedPath(p).toLowerCase() === lower,
  );
  if (ci) return ci;

  const suffixMatches = scannedPaths.filter((p) => {
    const normP = normalizeScannedPath(p).toLowerCase();
    return normP === lower || normP.endsWith(`/${lower}`);
  });
  if (suffixMatches.length === 1) {
    return suffixMatches[0];
  }

  return rawFileRef;
};

export const buildRequestFlowAdapter = (
  input: ExplorerInputData,
  options: ExplorerViewOptions,
  fileMapNodeIds: ReadonlySet<string>,
  flowIndex = 0,
): ExplorerAdapterOutput => {
  const stories = normalizeDataFlowStories(
    input.dataFlow,
    input.dataFlow?.nodes ?? [],
    input.dataFlow?.edges ?? [],
  );
  const activeStory = stories[Math.min(flowIndex, Math.max(0, stories.length - 1))];
  const scannedPaths = (input.repoFiles ?? []).map((f) => f.path);

  // Never drop titled nodes solely because fileRef or edge quote failed verification.
  const titledNodes = (activeStory?.nodes ?? [])
    .filter((node) => node.title.trim().length > 0)
    .map((node) => {
      const resolvedFileRef = resolveNodeFileRef(node.fileRef, scannedPaths);
      if (resolvedFileRef === node.fileRef) {
        return node;
      }
      return {
        ...node,
        ...(resolvedFileRef ? { fileRef: resolvedFileRef } : { fileRef: undefined }),
      };
    });

  const validNodeIds = new Set(titledNodes.map((n) => n.id));
  const allStoryEdges = (activeStory?.edges ?? []).filter(
    (edge) =>
      edge.source !== edge.target &&
      validNodeIds.has(edge.source) &&
      validNodeIds.has(edge.target),
  );

  const filteredEdges = allStoryEdges.filter((edge) => {
    if (options.showFailurePaths) return true;
    if (edge.edgeType === "error") return false;
    return !/retry|dlq|fail|error|429|blocked/i.test(edge.label ?? "");
  });
  const rawSourceEdges =
    filteredEdges.length > 0 ? filteredEdges : allStoryEdges;

  // Only drop completely disconnected nodes when >= 4 connected nodes already exist
  const connectedNodeIds = new Set<string>();
  for (const edge of rawSourceEdges) {
    connectedNodeIds.add(edge.source);
    connectedNodeIds.add(edge.target);
  }
  const rawSourceNodes =
    connectedNodeIds.size >= 4
      ? titledNodes.filter((node) => connectedNodeIds.has(node.id))
      : titledNodes;

  if (rawSourceNodes.length < 2 || rawSourceEdges.length === 0) {
    const fallbackItems = (input.fallbackItems ?? []).map((item, idx) => ({
      id: `fallback-${idx + 1}`,
      title: item.title,
      detail: item.detail,
      badge: item.tag === "found_in_code" ? "Found in code" : "Inferred",
      fileRef: item.fileRef,
    }));

    return {
      id: "request_flow",
      label: "Request Flow",
      stepBarLabel: "Request steps",
      nodes: [],
      edges: [],
      groups: [],
      steps: [],
      nodeDetails: {},
      legend: [],
      modes: {
        supportsReadingLevel: true,
        supportsFailurePaths: true,
        supportsGroupBy: false,
        supportsMostImported: false,
        supportsOrderCheck: false,
      },
      mermaidSource: "flowchart LR",
      fallbackList: {
        heading: "Request steps",
        explanation:
          "This repository has too few connected flow stages for a multi-lane diagram. Review the sequential steps below.",
        items: fallbackItems,
      },
    };
  }

  // Dynamic domain lanes if present; otherwise fall back to legacy lane inference
  const dynamicLanes = input.dataFlow?.lanes?.length
    ? input.dataFlow.lanes
    : Array.from(
        new Set(
          rawSourceNodes
            .map((n) => n.lane)
            .filter((l): l is string => Boolean(l)),
        ),
      );
  const hasDynamicLanes = dynamicLanes.length > 0;
  const dynamicLaneIndex = new Map(dynamicLanes.map((l, idx) => [l, idx]));

  const layoutNodesInput: RawLayoutNode[] = rawSourceNodes.map((node, idx) => {
    const nodeState =
      node.kind === "external"
        ? "external"
        : node.tag === "inferred"
          ? "inferred"
          : "found_in_code";

    if (hasDynamicLanes) {
      const laneLabel = node.lane ?? dynamicLanes[0];
      const laneIdx = dynamicLaneIndex.get(laneLabel) ?? 0;
      const tone: ExplorerTone =
        node.kind === "external"
          ? "violet"
          : DYNAMIC_TONE_CYCLE[laneIdx % DYNAMIC_TONE_CYCLE.length];
      const iconKey = mapNodeKindToIcon(node.kind);
      return {
        id: node.id,
        title: node.title,
        subtitle: node.subtitle ?? node.fileRef,
        groupId: laneLabel,
        groupLabel: laneLabel,
        groupTone: tone,
        groupIconKey: iconKey,
        stepNumber: idx + 1,
        iconKey,
        nodeState,
        filePath: node.fileRef,
      };
    }

    const lane = getNodeLane(node.kind, node);
    const meta = LEGACY_LANE_META[lane];
    return {
      id: node.id,
      title: node.title,
      subtitle: node.subtitle,
      groupId: lane,
      groupLabel: lane,
      groupTone: meta.tone,
      groupIconKey: meta.iconKey,
      stepNumber: idx + 1,
      iconKey: mapNodeKindToIcon(node.kind),
      nodeState,
      filePath: node.fileRef,
    };
  });

  // Number ONLY the main path (`type === "main"` or legacy non-failure edges)
  let mainStepCounter = 0;
  let hasInferredEdges = false;

  const layoutEdgesInput: RawLayoutEdge[] = rawSourceEdges.map((edge) => {
    const labelText = edge.label ?? "";
    const isUnverified = edge.verified === false;
    if (isUnverified) {
      hasInferredEdges = true;
    }

    const isHardError =
      edge.edgeType === "error" ||
      /429|blocked|secret|unauthorized|forbidden/i.test(labelText);
    const isRetry =
      !isHardError && /retry|dlq|fail|fallback|error/i.test(labelText);
    const isBranch = edge.edgeType === "branch";

    const isMainPath = edge.edgeType
      ? edge.edgeType === "main"
      : !isHardError && !isRetry;

    if (isMainPath) {
      mainStepCounter += 1;
    }

    const kind: ExplorerEdgeKind = isUnverified
      ? "inferred"
      : isHardError
        ? "error"
        : isRetry
          ? "retry"
          : isBranch
            ? "branch"
            : "flow";

    const errorTag =
      isHardError && !isUnverified
        ? /429/.test(labelText)
          ? "429"
          : "Error"
        : undefined;

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      kind,
      stepNumber: isMainPath ? mainStepCounter : undefined,
      label: edge.label,
      errorTag,
      isInferred: isUnverified,
      alwaysShowVerb: isBranch || isHardError || isRetry,
    };
  });

  const { nodes, edges, groups } = layoutExplorerGraph(
    layoutNodesInput,
    layoutEdgesInput,
    hasDynamicLanes ? dynamicLanes : LEGACY_LANE_ORDER,
  );

  const edgeKindById = new Map(edges.map((e) => [e.id, e.kind]));
  const normalizedSteps: ExplorerStep[] = (activeStory?.steps ?? []).map(
    (step, idx) => {
      const node = rawSourceNodes.find((n) => n.id === step.nodeId);
      const edgeKind = step.edgeId ? edgeKindById.get(step.edgeId) : undefined;
      const isBranch =
        edgeKind === "branch" || edgeKind === "retry" || edgeKind === "error";
      return {
        id: `rf-step-${idx + 1}`,
        index: idx,
        title: step.title,
        plain: step.plain,
        technical: step.technical,
        nodeId: step.nodeId,
        edgeId: step.edgeId,
        isBranch,
        dataIn: step.dataIn,
        dataOut: step.dataOut,
        changed: step.changed,
        linkedFilePath: node?.fileRef,
      };
    },
  );

  const nodeDetails: Record<string, ExplorerNodeDetail> = {};
  for (const node of rawSourceNodes) {
    const hasFileMapTarget = Boolean(
      node.fileRef && fileMapNodeIds.has(node.fileRef),
    );
    nodeDetails[node.id] = {
      id: node.id,
      title: node.title,
      subtitle: node.subtitle,
      summary: node.summary,
      explanation: node.explanation,
      interviewTakeaway: node.interviewTakeaway,
      codeSnippet: node.codeSnippet,
      codeLanguage: node.codeLanguage,
      fileRef: node.fileRef,
      tag: node.tag ?? "found_in_code",
      githubUrl: buildGitHubFileUrl(
        input.repoUrl,
        input.commitSha,
        input.defaultBranch,
        node.fileRef,
      ),
      crossLinks:
        hasFileMapTarget && node.fileRef
          ? [
              {
                targetAdapter: "file_map",
                targetNodeId: node.fileRef,
                label: `Where in the code? (${node.fileRef})`,
              },
            ]
          : undefined,
    };
  }

  const lifecycle = extractJobLifecycle(rawSourceNodes, activeStory?.steps ?? []);

  return {
    id: "request_flow",
    label: "Request Flow",
    stepBarLabel: "Request steps",
    nodes,
    edges,
    groups,
    steps: normalizedSteps,
    nodeDetails,
    legend: [
      { id: "flow", label: "Main path (verified)", style: "solid" },
      { id: "retry", label: "Branch / retry", style: "dashed-amber" },
      { id: "error", label: "Failure / error", style: "dashed-red" },
      ...(hasInferredEdges
        ? [{ id: "inferred", label: "Inferred", style: "dashed-neutral" as const }]
        : []),
    ],
    modes: {
      supportsReadingLevel: true,
      supportsFailurePaths: true,
      supportsGroupBy: false,
      supportsMostImported: false,
      supportsOrderCheck: true,
    },
    mermaidSource: exportGraphAsMermaid(rawSourceNodes, rawSourceEdges),
    lifecycle,
  };
};
