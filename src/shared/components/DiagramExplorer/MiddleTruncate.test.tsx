import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createExplorerInteractionStore } from "./explorerStore";
import { ExplorerNodeCard } from "./ExplorerNodeCard";
import type { ExplorerNodeState } from "./explorer.types";
import {
  computeDuplicateBasenamePrefixes,
  formatPathTail,
  MiddleTruncate,
  middleTruncateText,
} from "./MiddleTruncate";

vi.mock("@xyflow/react", () => ({
  Handle: () => null,
  Position: { Top: "top", Right: "right", Bottom: "bottom", Left: "left" },
}));

describe("MiddleTruncate & path disambiguation", () => {
  it("middle-truncates long filenames while preserving the extension", () => {
    const shortened = middleTruncateText("useFileReviewPage.ts", 16);
    expect(shortened.endsWith(".ts")).toBe(true);
    expect(shortened).toContain("…");
    expect(shortened.length).toBeLessThanOrEqual(16);

    // Short titles stay untouched
    expect(middleTruncateText("page.tsx", 16)).toBe("page.tsx");
  });

  it("formats directory tails with leading ellipsis", () => {
    expect(
      formatPathTail("src/features/FileReview/view/FileReviewView.tsx"),
    ).toBe("…/FileReview/view");
    expect(formatPathTail("src/app/page.tsx")).toBe("src/app");
    expect(formatPathTail("package.json")).toBe("");
  });

  it("adds distinguishing parent prefixes for duplicate basenames (e.g. four page.tsx)", () => {
    const prefixes = computeDuplicateBasenamePrefixes([
      "src/app/page.tsx",
      "src/app/files/page.tsx",
      "src/app/key/page.tsx",
      "src/app/notes/page.tsx",
      "src/app/layout.tsx",
    ]);

    expect(prefixes.get("src/app/page.tsx")).toBe("");
    expect(prefixes.get("src/app/files/page.tsx")).toBe("files/");
    expect(prefixes.get("src/app/key/page.tsx")).toBe("key/");
    expect(prefixes.get("src/app/notes/page.tsx")).toBe("notes/");
    expect(prefixes.has("src/app/layout.tsx")).toBe(false);
  });

  it("renders MiddleTruncate with full text in the title attribute", () => {
    render(<MiddleTruncate text="evidence.validator.ts" maxChars={16} />);
    const el = screen.getByTitle("evidence.validator.ts");
    expect(el.textContent).toContain("…");
    expect(el.textContent?.endsWith(".ts")).toBe(true);
  });

  it("renders all 4 distinct ExplorerNodeCard states (Found in code, Inferred, External, Not scanned) with border + icon + label", () => {
    const store = createExplorerInteractionStore();
    const states: Array<{ state: ExplorerNodeState; label: string; borderClass: string }> = [
      { state: "found_in_code", label: "Found in code", borderClass: "bg-surface-2" },
      { state: "inferred", label: "Inferred", borderClass: "border-l-sem-amber-rule" },
      { state: "external", label: "External", borderClass: "border-dashed" },
      { state: "not_scanned", label: "Not scanned", borderClass: "border-dotted" },
    ];

    for (const item of states) {
      const { unmount } = render(
        <ExplorerNodeCard
          id={`n-${item.state}`}
          type="explorerNode"
          selected={false}
          dragging={false}
          draggable={false}
          selectable={true}
          deletable={false}
          zIndex={1}
          isConnectable={false}
          positionAbsoluteX={0}
          positionAbsoluteY={0}
          data={{
            node: {
              id: `n-${item.state}`,
              title: "page.tsx",
              titlePrefix: "files/",
              subtitle: "src/app/files",
              groupId: "src/app",
              x: 0,
              y: 0,
              width: 220,
              height: 72,
              iconKey: "file",
              roleTag: "Entry",
              fanInCount: 2,
              nodeState: item.state,
              isUnscanned: item.state === "not_scanned",
            },
            store,
            neighborIds: new Set<string>(),
            onSelect: vi.fn(),
            onHover: vi.fn(),
          }}
        />,
      );
      const card = screen.getByRole("button", { name: "page.tsx" });
      expect(card.className).toContain(item.borderClass);
      expect(screen.getByText(item.label)).toBeInTheDocument();
      expect(screen.getByText("files/")).toBeInTheDocument();
      expect(screen.getByText("← 2")).toBeInTheDocument();
      unmount();
    }
  });
});
