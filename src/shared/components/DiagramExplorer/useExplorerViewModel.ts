"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getStorageItem, setStorageItem } from "@/shared/utils/storage.utils";
import { buildFileMapAdapter } from "./fileMapAdapter";
import { computeHoverTrace, findShortestPath } from "./explorerLayout.utils";
import { createExplorerInteractionStore } from "./explorerStore";
import type {
  ExplorerAdapterId,
  ExplorerAdapterOutput,
  ExplorerCrossLink,
  ExplorerFileGroupBy,
  ExplorerInputData,
  ExplorerReadingLevel,
  ExplorerViewOptions,
  ExplorerViewportState,
} from "./explorer.types";
import { buildRequestFlowAdapter } from "./requestFlowAdapter";

const HINT_STORAGE_KEY = "paliwanag_explorer_hint_seen";

const getVisitedStorageKey = (repoKey: string, adapterId: ExplorerAdapterId) =>
  `paliwanag_explorer_visited::${repoKey}::${adapterId}`;

const getBestScoreStorageKey = (repoKey: string) =>
  `paliwanag_explorer_recall_best::${repoKey}`;

const readVisitedSet = (repoKey: string, adapterId: ExplorerAdapterId): Set<string> => {
  const raw = getStorageItem(getVisitedStorageKey(repoKey, adapterId));
  if (!raw) return new Set();
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? new Set(parsed.filter((item): item is string => typeof item === "string"))
      : new Set();
  } catch {
    return new Set();
  }
};

const readBestScore = (repoKey: string): number => {
  const raw = getStorageItem(getBestScoreStorageKey(repoKey));
  const num = raw ? Number(raw) : 0;
  return Number.isFinite(num) && num > 0 ? num : 0;
};

export interface UseExplorerViewModelResult {
  readonly activeAdapterId: ExplorerAdapterId;
  readonly activeAdapter: ExplorerAdapterOutput;
  readonly hasFileMap: boolean;
  readonly options: ExplorerViewOptions;
  readonly store: ReturnType<typeof createExplorerInteractionStore>;
  readonly activeStepIndex: number;
  readonly isPlaying: boolean;
  readonly isSearchOpen: boolean;
  readonly isKeyboardHelpOpen: boolean;
  readonly isHintVisible: boolean;
  readonly copiedMermaid: boolean;
  readonly visitedCount: number;
  readonly totalNodeCount: number;
  readonly bestOrderScore: number;
  readonly pendingPanNodeId: string | null;
  readonly clearPendingPan: () => void;
  readonly saveTabViewport: (vp: ExplorerViewportState) => void;
  readonly getSavedTabViewport: (tab: ExplorerAdapterId) => ExplorerViewportState | null;
  readonly setActiveAdapterId: (next: ExplorerAdapterId) => void;
  readonly setReadingLevel: (level: ExplorerReadingLevel) => void;
  readonly toggleFailurePaths: () => void;
  readonly toggleLegend: () => void;
  readonly setGroupBy: (groupBy: ExplorerFileGroupBy) => void;
  readonly toggleNotScanned: () => void;
  readonly toggleBundleEdges: () => void;
  readonly toggleMostImportedLens: () => void;
  readonly toggleFileMapListView: () => void;
  readonly toggleFocusMode: () => void;
  readonly toggleRecallMode: () => void;
  readonly toggleOrderCheckMode: () => void;
  readonly showAllRecallNodes: () => void;
  readonly handleHoverNode: (nodeId: string | null) => void;
  readonly handleHoverEdge: (edgeId: string | null) => void;
  readonly handleSelectNode: (nodeId: string | null, shiftKey?: boolean) => void;
  readonly handleStepChange: (index: number) => void;
  readonly handleTogglePlay: () => void;
  readonly handleCrossLink: (link: ExplorerCrossLink) => void;
  readonly handleSearchSelect: (nodeId: string) => void;
  readonly handleCopyMermaid: () => Promise<void>;
  readonly setSearchOpen: (open: boolean) => void;
  readonly setKeyboardHelpOpen: (open: boolean) => void;
  readonly dismissHint: () => void;
  readonly moveSelectionByDirection: (dir: "left" | "right" | "up" | "down") => void;
}

export const useExplorerViewModel = (
  input: ExplorerInputData,
): UseExplorerViewModelResult => {
  const store = useMemo(() => createExplorerInteractionStore(), []);

  const [activeAdapterId, setActiveAdapterIdState] =
    useState<ExplorerAdapterId>(() => {
      if (typeof window !== "undefined" && /^#explore=map:/.test(window.location.hash)) {
        return "file_map";
      }
      return "request_flow";
    });
  const [options, setOptions] = useState<ExplorerViewOptions>({
    readingLevel: "simple",
    showFailurePaths: true,
    showLegend: false,
    groupBy: "folder",
    showNotScanned: true,
    bundleFolderEdges: true,
    mostImportedLens: false,
    fileMapListView: false,
  });

  const [stepByTab, setStepByTab] = useState<Record<ExplorerAdapterId, number>>(
    () => {
      if (typeof window !== "undefined") {
        const flowMatch = window.location.hash.match(
          /^#explore=flow:([^:]+):(\d+)$/,
        );
        if (flowMatch) {
          return {
            request_flow: Math.max(0, Number(flowMatch[2]) - 1),
            file_map: 0,
          };
        }
      }
      return { request_flow: 0, file_map: 0 };
    },
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [isKeyboardHelpOpen, setKeyboardHelpOpen] = useState(false);
  const [copiedMermaid, setCopiedMermaid] = useState(false);
  const [hintDismissed, setHintDismissed] = useState<boolean>(
    () => getStorageItem(HINT_STORAGE_KEY) === "1",
  );
  const [visitedVersion, setVisitedVersion] = useState(0);
  const [bestOrderScore, setBestOrderScore] = useState<number>(() =>
    readBestScore(input.repoKey),
  );
  const [pendingPanNodeId, setPendingPanNodeId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const mapMatch = window.location.hash.match(/^#explore=map:(.+)$/);
      if (mapMatch) {
        return decodeURIComponent(mapMatch[1]);
      }
    }
    return null;
  });

  const viewportByTabRef = useRef<
    Partial<Record<ExplorerAdapterId, ExplorerViewportState>>
  >({});
  const selectionByTabRef = useRef<
    Partial<Record<ExplorerAdapterId, string | null>>
  >({});

  // Build cross-reference maps between Request Flow and File Map
  const flowStepByFileRef = useMemo(() => {
    const map = new Map<
      string,
      { readonly stepNumber: number; readonly nodeId: string; readonly nodeTitle: string }
    >();
    const rawNodes = input.dataFlow?.nodes ?? [];
    rawNodes.forEach((node, idx) => {
      if (node.fileRef && !map.has(node.fileRef)) {
        map.set(node.fileRef, {
          stepNumber: idx + 1,
          nodeId: node.id,
          nodeTitle: node.title,
        });
      }
    });
    return map;
  }, [input.dataFlow]);

  const fileMapAdapter = useMemo(
    () => buildFileMapAdapter(input, options, flowStepByFileRef),
    [input, options, flowStepByFileRef],
  );

  const fileMapNodeIds = useMemo(
    () => new Set(fileMapAdapter?.nodes.map((n) => n.id) ?? []),
    [fileMapAdapter],
  );

  const requestFlowAdapter = useMemo(
    () => buildRequestFlowAdapter(input, options, fileMapNodeIds),
    [input, options, fileMapNodeIds],
  );

  const hasFileMap = Boolean(fileMapAdapter);
  const resolvedAdapterId: ExplorerAdapterId =
    activeAdapterId === "file_map" && fileMapAdapter
      ? "file_map"
      : "request_flow";

  const activeAdapter =
    resolvedAdapterId === "file_map" && fileMapAdapter
      ? fileMapAdapter
      : requestFlowAdapter;

  const activeStepIndex = Math.min(
    stepByTab[resolvedAdapterId],
    Math.max(0, activeAdapter.steps.length - 1),
  );
  const activeStepIndexRef = useRef(activeStepIndex);
  useEffect(() => {
    activeStepIndexRef.current = activeStepIndex;
  }, [activeStepIndex]);

  // Sync external store visited markers & map deep-link selection on mount/switch
  useEffect(() => {
    const visited = readVisitedSet(input.repoKey, resolvedAdapterId);
    const mapMatch =
      typeof window !== "undefined"
        ? window.location.hash.match(/^#explore=map:(.+)$/)
        : null;
    if (
      mapMatch &&
      resolvedAdapterId === "file_map" &&
      fileMapAdapter?.nodeDetails[decodeURIComponent(mapMatch[1])]
    ) {
      const decodedPath = decodeURIComponent(mapMatch[1]);
      selectionByTabRef.current.file_map = decodedPath;
      store.patch({ visitedNodeIds: visited, selectedNodeId: decodedPath });
      return;
    }
    store.patch({ visitedNodeIds: visited });
  }, [input.repoKey, resolvedAdapterId, fileMapAdapter, store, visitedVersion]);

  const dismissHint = useCallback(() => {
    setHintDismissed(true);
    setStorageItem(HINT_STORAGE_KEY, "1");
  }, []);

  const updateHashDeepLink = useCallback(
    (adapterId: ExplorerAdapterId, stepIdx?: number, filePath?: string | null) => {
      if (typeof window === "undefined" || !window.history?.replaceState) {
        return;
      }
      const nextHash =
        adapterId === "file_map" && filePath
          ? `#explore=map:${encodeURIComponent(filePath)}`
          : `#explore=flow:primary:${(stepIdx ?? 0) + 1}`;
      try {
        window.history.replaceState(null, "", nextHash);
      } catch {
        // Ignore restricted history environments
      }
    },
    [],
  );

  const markNodeVisited = useCallback(
    (nodeId: string, adapterId: ExplorerAdapterId) => {
      const current = readVisitedSet(input.repoKey, adapterId);
      if (current.has(nodeId)) return;
      current.add(nodeId);
      setStorageItem(
        getVisitedStorageKey(input.repoKey, adapterId),
        JSON.stringify(Array.from(current)),
      );
      store.patch({ visitedNodeIds: new Set(current) });
      setVisitedVersion((v) => v + 1);
    },
    [input.repoKey, store],
  );

  const setActiveAdapterId = useCallback(
    (next: ExplorerAdapterId) => {
      if (next === "file_map" && !fileMapAdapter) return;
      setIsPlaying(false);
      setActiveAdapterIdState(next);
      const savedSel = selectionByTabRef.current[next] ?? null;
      store.patch({
        selectedNodeId: savedSel,
        hoveredNodeId: null,
        hoveredEdgeId: null,
        tracedNodeIds: new Set(),
        tracedEdgeIds: new Set(),
        pathTraceNodeIds: [],
        orderCheckMode: false,
        orderPickedIds: [],
        wrongPickNodeId: null,
      });
    },
    [fileMapAdapter, store],
  );

  const handleHoverNode = useCallback(
    (nodeId: string | null) => {
      if (!nodeId) {
        const snap = store.getSnapshot();
        // Keep path trace if active; otherwise clear hover trace
        if (snap.pathTraceNodeIds.length > 0) {
          store.patch({ hoveredNodeId: null });
          return;
        }
        store.patch({
          hoveredNodeId: null,
          tracedNodeIds: new Set(),
          tracedEdgeIds: new Set(),
        });
        return;
      }

      const trace = computeHoverTrace(activeAdapter.edges, nodeId);
      store.patch({
        hoveredNodeId: nodeId,
        hoveredEdgeId: null,
        tracedNodeIds: trace.nodeIds,
        tracedEdgeIds: trace.edgeIds,
      });
    },
    [activeAdapter.edges, store],
  );

  const handleHoverEdge = useCallback(
    (edgeId: string | null) => {
      if (!edgeId) {
        store.patch({
          hoveredEdgeId: null,
          tracedNodeIds: new Set(),
          tracedEdgeIds: new Set(),
        });
        return;
      }
      const edge = activeAdapter.edges.find((e) => e.id === edgeId);
      if (!edge) return;
      store.patch({
        hoveredEdgeId: edgeId,
        hoveredNodeId: null,
        tracedNodeIds: new Set([edge.source, edge.target]),
        tracedEdgeIds: new Set([edge.id]),
      });
    },
    [activeAdapter.edges, store],
  );

  const handleSelectNode = useCallback(
    (nodeId: string | null, shiftKey = false) => {
      dismissHint();
      const snap = store.getSnapshot();

      if (!nodeId) {
        selectionByTabRef.current[resolvedAdapterId] = null;
        store.patch({
          selectedNodeId: null,
          pathTraceNodeIds: [],
          tracedNodeIds: new Set(),
          tracedEdgeIds: new Set(),
          wrongPickNodeId: null,
        });
        return;
      }

      // Recall "Check order" mode on Request Flow
      if (snap.recallMode && snap.orderCheckMode && resolvedAdapterId === "request_flow") {
        const expectedOrder = activeAdapter.nodes.map((n) => n.id);
        const nextExpected = expectedOrder[snap.orderPickedIds.length];
        if (nodeId === nextExpected) {
          const nextPicked = [...snap.orderPickedIds, nodeId];
          const nextRevealed = new Set(snap.revealedNodeIds);
          nextRevealed.add(nodeId);
          store.patch({
            orderPickedIds: nextPicked,
            revealedNodeIds: nextRevealed,
            wrongPickNodeId: null,
            selectedNodeId: nodeId,
          });
          if (nextPicked.length > bestOrderScore) {
            setBestOrderScore(nextPicked.length);
            setStorageItem(
              getBestScoreStorageKey(input.repoKey),
              String(nextPicked.length),
            );
          }
          markNodeVisited(nodeId, resolvedAdapterId);
        } else {
          store.patch({ wrongPickNodeId: nodeId });
          window.setTimeout(() => {
            if (store.getSnapshot().wrongPickNodeId === nodeId) {
              store.patch({ wrongPickNodeId: null });
            }
          }, 900);
        }
        return;
      }

      // Standard Recall reveal
      if (snap.recallMode) {
        const nextRevealed = new Set(snap.revealedNodeIds);
        nextRevealed.add(nodeId);
        store.patch({ revealedNodeIds: nextRevealed });
      }

      // Shift+Click shortest path trace
      if (shiftKey && snap.selectedNodeId && snap.selectedNodeId !== nodeId) {
        const shortest = findShortestPath(
          activeAdapter.edges,
          snap.selectedNodeId,
          nodeId,
        );
        if (shortest) {
          store.patch({
            selectedNodeId: nodeId,
            pathTraceNodeIds: shortest.nodeIds,
            tracedNodeIds: new Set(shortest.nodeIds),
            tracedEdgeIds: new Set(shortest.edgeIds),
          });
          selectionByTabRef.current[resolvedAdapterId] = nodeId;
          markNodeVisited(nodeId, resolvedAdapterId);
          return;
        }
      }

      selectionByTabRef.current[resolvedAdapterId] = nodeId;
      store.patch({
        selectedNodeId: nodeId,
        pathTraceNodeIds: [],
      });
      markNodeVisited(nodeId, resolvedAdapterId);

      if (resolvedAdapterId === "file_map") {
        updateHashDeepLink("file_map", undefined, nodeId);
      } else {
        const stepIdx = activeAdapter.steps.findIndex((s) => s.nodeId === nodeId);
        if (stepIdx >= 0) {
          setStepByTab((prev) => ({ ...prev, request_flow: stepIdx }));
          updateHashDeepLink("request_flow", stepIdx);
        }
      }
    },
    [
      dismissHint,
      store,
      resolvedAdapterId,
      activeAdapter.nodes,
      activeAdapter.edges,
      activeAdapter.steps,
      bestOrderScore,
      input.repoKey,
      markNodeVisited,
      updateHashDeepLink,
    ],
  );

  const handleStepChange = useCallback(
    (index: number) => {
      dismissHint();
      const clamped = Math.max(
        0,
        Math.min(activeAdapter.steps.length - 1, index),
      );
      setStepByTab((prev) => ({ ...prev, [resolvedAdapterId]: clamped }));
      const step = activeAdapter.steps[clamped];
      if (step) {
        store.patch({
          activeStepNodeId: step.nodeId,
          isStepping: true,
        });
        setPendingPanNodeId(step.nodeId);
        if (resolvedAdapterId === "request_flow") {
          updateHashDeepLink("request_flow", clamped);
        } else {
          updateHashDeepLink("file_map", undefined, step.nodeId);
        }
      }
    },
    [dismissHint, activeAdapter.steps, resolvedAdapterId, store, updateHashDeepLink],
  );

  const handleTogglePlay = useCallback(() => {
    dismissHint();
    setIsPlaying((prev) => !prev);
  }, [dismissHint]);

  // Step auto-advance when playing — never call store.patch inside a state updater
  useEffect(() => {
    if (!isPlaying || activeAdapter.steps.length <= 1) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      const nextIdx =
        (activeStepIndexRef.current + 1) % activeAdapter.steps.length;
      activeStepIndexRef.current = nextIdx;
      setStepByTab((prev) => ({ ...prev, [resolvedAdapterId]: nextIdx }));
      const step = activeAdapter.steps[nextIdx];
      if (step) {
        store.patch({ activeStepNodeId: step.nodeId, isStepping: true });
        setPendingPanNodeId(step.nodeId);
      }
    }, 2_000);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeAdapter.steps, resolvedAdapterId, store]);

  const handleCrossLink = useCallback(
    (link: ExplorerCrossLink) => {
      dismissHint();
      setIsPlaying(false);
      if (link.targetAdapter === "file_map" && !fileMapAdapter) return;
      setActiveAdapterIdState(link.targetAdapter);
      selectionByTabRef.current[link.targetAdapter] = link.targetNodeId;
      store.patch({
        selectedNodeId: link.targetNodeId,
        hoveredNodeId: null,
        hoveredEdgeId: null,
        pathTraceNodeIds: [],
      });
      markNodeVisited(link.targetNodeId, link.targetAdapter);
      setPendingPanNodeId(link.targetNodeId);
      if (link.targetAdapter === "file_map") {
        updateHashDeepLink("file_map", undefined, link.targetNodeId);
      } else {
        const stepIdx = requestFlowAdapter.steps.findIndex(
          (s) => s.nodeId === link.targetNodeId,
        );
        if (stepIdx >= 0) {
          setStepByTab((prev) => ({ ...prev, request_flow: stepIdx }));
          updateHashDeepLink("request_flow", stepIdx);
        }
      }
    },
    [
      dismissHint,
      fileMapAdapter,
      store,
      markNodeVisited,
      updateHashDeepLink,
      requestFlowAdapter.steps,
    ],
  );

  const handleSearchSelect = useCallback(
    (nodeId: string) => {
      setSearchOpen(false);
      handleSelectNode(nodeId, false);
      setPendingPanNodeId(nodeId);
    },
    [handleSelectNode],
  );

  const handleCopyMermaid = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(activeAdapter.mermaidSource);
      setCopiedMermaid(true);
      window.setTimeout(() => setCopiedMermaid(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }, [activeAdapter.mermaidSource]);

  const moveSelectionByDirection = useCallback(
    (dir: "left" | "right" | "up" | "down") => {
      const nodes = activeAdapter.nodes;
      if (nodes.length === 0) return;
      const currentId = store.getSnapshot().selectedNodeId;
      const current = nodes.find((n) => n.id === currentId) ?? nodes[0];

      // Prefer connected neighbors in the pressed direction
      const connectedIds = new Set<string>();
      for (const e of activeAdapter.edges) {
        if (e.source === current.id) connectedIds.add(e.target);
        if (e.target === current.id) connectedIds.add(e.source);
      }

      const candidates = nodes.filter((n) => {
        if (n.id === current.id) return false;
        const dx = n.x - current.x;
        const dy = n.y - current.y;
        if (dir === "right") return dx > 10;
        if (dir === "left") return dx < -10;
        if (dir === "down") return dy > 10;
        return dy < -10;
      });

      const connectedCandidates = candidates.filter((c) => connectedIds.has(c.id));
      const pool = connectedCandidates.length > 0 ? connectedCandidates : candidates;
      if (pool.length === 0) return;

      pool.sort(
        (a, b) =>
          Math.hypot(a.x - current.x, a.y - current.y) -
          Math.hypot(b.x - current.x, b.y - current.y),
      );
      handleSelectNode(pool[0].id, false);
      setPendingPanNodeId(pool[0].id);
    },
    [activeAdapter.nodes, activeAdapter.edges, store, handleSelectNode],
  );

  const visitedCount = Array.from(store.getSnapshot().visitedNodeIds).filter((id) =>
    activeAdapter.nodes.some((n) => n.id === id),
  ).length;

  return {
    activeAdapterId: resolvedAdapterId,
    activeAdapter,
    hasFileMap,
    options,
    store,
    activeStepIndex,
    isPlaying,
    isSearchOpen,
    isKeyboardHelpOpen,
    isHintVisible: !hintDismissed,
    copiedMermaid,
    visitedCount,
    totalNodeCount: activeAdapter.nodes.length,
    bestOrderScore,
    pendingPanNodeId,
    clearPendingPan: useCallback(() => setPendingPanNodeId(null), []),
    saveTabViewport: useCallback(
      (vp: ExplorerViewportState) => {
        viewportByTabRef.current[resolvedAdapterId] = vp;
      },
      [resolvedAdapterId],
    ),
    getSavedTabViewport: useCallback(
      (tab: ExplorerAdapterId) => viewportByTabRef.current[tab] ?? null,
      [],
    ),
    setActiveAdapterId,
    setReadingLevel: useCallback(
      (readingLevel: ExplorerReadingLevel) =>
        setOptions((prev) => ({ ...prev, readingLevel })),
      [],
    ),
    toggleFailurePaths: useCallback(
      () =>
        setOptions((prev) => ({
          ...prev,
          showFailurePaths: !prev.showFailurePaths,
        })),
      [],
    ),
    toggleLegend: useCallback(
      () =>
        setOptions((prev) => ({
          ...prev,
          showLegend: !prev.showLegend,
        })),
      [],
    ),
    setGroupBy: useCallback(
      (groupBy: ExplorerFileGroupBy) =>
        setOptions((prev) => ({ ...prev, groupBy })),
      [],
    ),
    toggleNotScanned: useCallback(
      () =>
        setOptions((prev) => ({
          ...prev,
          showNotScanned: !prev.showNotScanned,
        })),
      [],
    ),
    toggleBundleEdges: useCallback(
      () =>
        setOptions((prev) => ({
          ...prev,
          bundleFolderEdges: !prev.bundleFolderEdges,
        })),
      [],
    ),
    toggleMostImportedLens: useCallback(
      () =>
        setOptions((prev) => ({
          ...prev,
          mostImportedLens: !prev.mostImportedLens,
        })),
      [],
    ),
    toggleFileMapListView: useCallback(
      () =>
        setOptions((prev) => ({
          ...prev,
          fileMapListView: !prev.fileMapListView,
        })),
      [],
    ),
    toggleFocusMode: useCallback(() => {
      const snap = store.getSnapshot();
      store.patch({ focusMode: !snap.focusMode });
    }, [store]),
    toggleRecallMode: useCallback(() => {
      const snap = store.getSnapshot();
      const nextRecall = !snap.recallMode;
      store.patch({
        recallMode: nextRecall,
        revealedNodeIds: new Set(),
        orderCheckMode: false,
        orderPickedIds: [],
        wrongPickNodeId: null,
      });
    }, [store]),
    toggleOrderCheckMode: useCallback(() => {
      const snap = store.getSnapshot();
      store.patch({
        recallMode: true,
        orderCheckMode: !snap.orderCheckMode,
        orderPickedIds: [],
        revealedNodeIds: new Set(),
        wrongPickNodeId: null,
      });
    }, [store]),
    showAllRecallNodes: useCallback(() => {
      store.patch({
        recallMode: false,
        orderCheckMode: false,
        orderPickedIds: [],
        revealedNodeIds: new Set(),
        wrongPickNodeId: null,
      });
    }, [store]),
    handleHoverNode,
    handleHoverEdge,
    handleSelectNode,
    handleStepChange,
    handleTogglePlay,
    handleCrossLink,
    handleSearchSelect,
    handleCopyMermaid,
    setSearchOpen,
    setKeyboardHelpOpen,
    dismissHint,
    moveSelectionByDirection,
  };
};
