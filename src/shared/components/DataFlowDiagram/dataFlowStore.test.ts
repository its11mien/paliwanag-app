import { describe, expect, it, vi } from "vitest";
import { createDataFlowInteractionStore } from "./dataFlowStore";

describe("dataFlowStore", () => {
  it("tracks hover, selection, and active step updates and skips no-op emissions", () => {
    const store = createDataFlowInteractionStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    expect(store.getSnapshot()).toEqual({
      hoveredNodeId: null,
      selectedNodeId: null,
      activeStepNodeId: null,
      isStepping: false,
    });

    store.setHoveredNodeId("n1");
    store.setHoveredNodeId("n1"); // no-op
    expect(store.getSnapshot().hoveredNodeId).toBe("n1");
    expect(listener).toHaveBeenCalledTimes(1);

    store.setSelectedNodeId("n2");
    store.setSelectedNodeId("n2"); // no-op
    expect(store.getSnapshot().selectedNodeId).toBe("n2");
    expect(listener).toHaveBeenCalledTimes(2);

    store.setActiveStep("n3", true);
    store.setActiveStep("n3", true); // no-op
    expect(store.getSnapshot().activeStepNodeId).toBe("n3");
    expect(store.getSnapshot().isStepping).toBe(true);
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    store.setHoveredNodeId(null);
    expect(listener).toHaveBeenCalledTimes(3);
  });
});
