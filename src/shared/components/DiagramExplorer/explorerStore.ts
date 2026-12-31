"use client";

import { useSyncExternalStore } from "react";

export interface ExplorerInteractionSnapshot {
  readonly hoveredNodeId: string | null;
  readonly hoveredEdgeId: string | null;
  readonly selectedNodeId: string | null;
  readonly activeStepNodeId: string | null;
  readonly isStepping: boolean;
  readonly focusMode: boolean;
  readonly recallMode: boolean;
  readonly orderCheckMode: boolean;
  readonly wrongPickNodeId: string | null;
  readonly tracedNodeIds: ReadonlySet<string>;
  readonly tracedEdgeIds: ReadonlySet<string>;
  readonly pathTraceNodeIds: readonly string[];
  readonly revealedNodeIds: ReadonlySet<string>;
  readonly orderPickedIds: readonly string[];
  readonly visitedNodeIds: ReadonlySet<string>;
}

const EMPTY_SET: ReadonlySet<string> = new Set();

const DEFAULT_SNAPSHOT: ExplorerInteractionSnapshot = {
  hoveredNodeId: null,
  hoveredEdgeId: null,
  selectedNodeId: null,
  activeStepNodeId: null,
  isStepping: false,
  focusMode: false,
  recallMode: false,
  orderCheckMode: false,
  wrongPickNodeId: null,
  tracedNodeIds: EMPTY_SET,
  tracedEdgeIds: EMPTY_SET,
  pathTraceNodeIds: [],
  revealedNodeIds: EMPTY_SET,
  orderPickedIds: [],
  visitedNodeIds: EMPTY_SET,
};

export interface ExplorerInteractionStore {
  readonly getSnapshot: () => ExplorerInteractionSnapshot;
  readonly subscribe: (listener: () => void) => () => void;
  readonly patch: (partial: Partial<ExplorerInteractionSnapshot>) => void;
  readonly resetTransient: () => void;
}

/**
 * External interaction store so hover traces, selection, focus dimming,
 * recall reveals, and visited markers NEVER recreate React Flow's `nodes` or `edges`.
 */
export const createExplorerInteractionStore = (): ExplorerInteractionStore => {
  let state: ExplorerInteractionSnapshot = DEFAULT_SNAPSHOT;
  const listeners = new Set<() => void>();

  const emit = () => {
    listeners.forEach((listener) => listener());
  };

  return {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    patch: (partial) => {
      let changed = false;
      for (const key of Object.keys(partial) as (keyof ExplorerInteractionSnapshot)[]) {
        if (state[key] !== partial[key]) {
          changed = true;
          break;
        }
      }
      if (!changed) {
        return;
      }
      state = { ...state, ...partial };
      emit();
    },
    resetTransient: () => {
      state = {
        ...state,
        hoveredNodeId: null,
        hoveredEdgeId: null,
        tracedNodeIds: EMPTY_SET,
        tracedEdgeIds: EMPTY_SET,
        wrongPickNodeId: null,
      };
      emit();
    },
  };
};

export const useExplorerStoreState = (
  store: ExplorerInteractionStore,
): ExplorerInteractionSnapshot =>
  useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => DEFAULT_SNAPSHOT,
  );
