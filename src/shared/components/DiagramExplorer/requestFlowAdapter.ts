import {
  exportGraphAsMermaid,
  extractJobLifecycle,
  getNodeLane,
  normalizeDataFlowStories,
} from "@/shared/components/DataFlowDiagram/dataFlowLayout.utils";
import type { DataFlowLane } from "@/shared/components/DataFlowDiagram/dataFlowLayout.utils";
import { layoutExplorerGraph } from "./explorerLayout.utils";
import type { RawLayoutEdge, RawLayoutNode } from "./explorerLayout.utils";
import type {
  ExplorerAdapterOutput,
  ExplorerIconKey,
  ExplorerInputData,
  ExplorerNodeDetail,
  ExplorerStep,
  ExplorerTone,
  ExplorerViewOptions,
} from "./explorer.types";

const LANE_ORDER: readonly DataFlowLane[] = [
  "Browser UI",
  "API",
  "Postgres",
  "Datastore",
  "Worker",
  "External API",
];

const LANE_META: Record<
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

  const rawSourceNodes = activeStory?.nodes ?? [];
  const rawSourceEdges = (activeStory?.edges ?? []).filter((edge) =>
    options.showFailurePaths
      ? true
      : !/retry|dlq|fail|error|429|blocked/i.test(edge.label ?? ""),
  );

  // Fallback when fewer than 3 nodes or no valid edges exist
  if (rawSourceNodes.length < 3 || rawSourceEdges.length === 0) {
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

  const layoutNodesInput: RawLayoutNode[] = rawSourceNodes.map((node, idx) => {
    const lane = getNodeLane(node.kind, node);
    const meta = LANE_META[lane];
    return {
      id: node.id,
      title: node.title,
      subtitle: node.subtitle,
      groupId: lane,
      groupLabel: lane,
      groupTone: meta.tone,
      groupIconKey: meta.iconKey,
      stepNumber: idx + 1,
      iconKey: (node.kind as ExplorerIconKey | undefined) ?? meta.iconKey,
      filePath: node.fileRef,
    };
  });

  const layoutEdgesInput: RawLayoutEdge[] = rawSourceEdges.map((edge, idx) => {
    const labelText = edge.label ?? "";
    const isHardError = /429|blocked|secret|unauthorized|forbidden/i.test(
      labelText,
    );
    const isRetry =
      !isHardError && /retry|dlq|fail|fallback|error/i.test(labelText);
    const errorTag = isHardError
      ? /429/.test(labelText)
        ? "429"
        : "Blocked"
      : undefined;

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      kind: isHardError ? "error" : isRetry ? "retry" : "flow",
      stepNumber: idx + 1,
      label: edge.label,
      errorTag,
    };
  });

  const { nodes, edges, groups } = layoutExplorerGraph(
    layoutNodesInput,
    layoutEdgesInput,
    LANE_ORDER,
  );

  const normalizedSteps: ExplorerStep[] = (activeStory?.steps ?? []).map(
    (step, idx) => {
      const node = rawSourceNodes.find((n) => n.id === step.nodeId);
      return {
        id: `rf-step-${idx + 1}`,
        index: idx,
        title: step.title,
        plain: step.plain,
        technical: step.technical,
        nodeId: step.nodeId,
        edgeId: step.edgeId,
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
      crossLinks: hasFileMapTarget && node.fileRef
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
      { id: "flow", label: "Request step", style: "solid" },
      { id: "retry", label: "Retry / fallback", style: "dashed-amber" },
      { id: "error", label: "Blocked / error", style: "dashed-red" },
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
