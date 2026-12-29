import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { SemanticCallout } from "./SemanticCallout";

const MockIcon = ({ className }: { className?: string }) =>
  createElement("svg", { "aria-hidden": "true", className });

describe("SemanticCallout", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders icon, uppercase semantic label, and neutral body across all four tones", () => {
    const tones = [
      { tone: "context" as const, label: "Likely follow-up", expectedRule: "border-l-sem-blue-rule" },
      { tone: "say" as const, label: "Say this first", expectedRule: "border-l-sem-emerald-rule" },
      { tone: "caution" as const, label: "Watch out", expectedRule: "border-l-sem-amber-rule" },
      { tone: "error" as const, label: "Blocked", expectedRule: "border-l-sem-red-rule" },
    ];

    for (const item of tones) {
      const { container, unmount } = render(
        <SemanticCallout tone={item.tone} label={item.label} Icon={MockIcon}>
          Body text stays neutral.
        </SemanticCallout>,
      );

      expect(screen.getByText(item.label)).toBeInTheDocument();
      expect(screen.getByText("Body text stays neutral.")).toBeInTheDocument();
      expect(container.firstElementChild?.className).toContain(item.expectedRule);
      expect(container.querySelector("svg")).not.toBeNull();
      if (item.tone === "error") {
        expect(screen.getByRole("alert")).toBeInTheDocument();
      }
      unmount();
    }
  });

  it("supports untinted surface mode", () => {
    const { container } = render(
      <SemanticCallout
        tone="say"
        label="Say this first"
        Icon={MockIcon}
        tinted={false}
      >
        Untinted callout
      </SemanticCallout>,
    );
    expect(container.firstElementChild?.className).toContain("bg-surface-1");
  });
});
