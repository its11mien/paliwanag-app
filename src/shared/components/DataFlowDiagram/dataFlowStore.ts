"use client";

import { useSyncExternalStore } from "react";

export interface DataFlowInteractionSnapshot {
  readonly hoveredNodeId: string | null;
  readonly selectedNodeId: string | null;
  readonly activeStepNodeId: string | null;
  readonly isStepping: boolean;
}

const DEFAULT_SNAPSHOT: DataFlowInteractionSnapshot = {
  hoveredNodeId: null,
  selectedNodeId: null,
  activeStepNodeId: null,
  isStepping: false,
};

export interface DataFlowInteractionStore {
  readonly getSnapshot: () => DataFlowInteractionSnapshot;
  readonly subscribe: (listener: () => void) => () => void;
  readonly setHoveredNodeId: (nodeId: string | null) => void;
  readonly setSelectedNodeId: (nodeId: string | null) => void;
  readonly setActiveStep: (nodeId: string | null, isStepping: boolean) => void;
}

/**
 * External interaction store so hovering, selecting, or stepping through
 * nodes NEVER recreates React Flow's `nodes` or `edges` arrays.
 */
export const createDataFlowInteractionStore = (): DataFlowInteractionStore => {
  let state: DataFlowInteractionSnapshot = DEFAULT_SNAPSHOT;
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
    setHoveredNodeId: (hoveredNodeId) => {
      if (state.hoveredNodeId === hoveredNodeId) {
        return;
      }
      state = { ...state, hoveredNodeId };
      emit();
    },
    setSelectedNodeId: (selectedNodeId) => {
      if (state.selectedNodeId === selectedNodeId) {
        return;
      }
      state = { ...state, selectedNodeId };
      emit();
    },
    setActiveStep: (activeStepNodeId, isStepping) => {
      if (
        state.activeStepNodeId === activeStepNodeId &&
        state.isStepping === isStepping
      ) {
        return;
      }
      state = { ...state, activeStepNodeId, isStepping };
      emit();
    },
  };
};

export const useDataFlowStoreState = (
  store: DataFlowInteractionStore,
): DataFlowInteractionSnapshot =>
  useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => DEFAULT_SNAPSHOT,
  );
