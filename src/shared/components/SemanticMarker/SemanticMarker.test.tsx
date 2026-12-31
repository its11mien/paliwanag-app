import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { SemanticMarker } from "./SemanticMarker";

const MockIcon = ({ className }: { className?: string }) =>
  createElement("svg", { "aria-hidden": "true", className });

describe("SemanticMarker", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders emerald token classes and icon for found_in_code", () => {
    const { container } = render(
      createElement(SemanticMarker, {
        kind: "found_in_code",
        label: "Found in code",
        Icon: MockIcon,
      }),
    );

    expect(screen.getByText("Found in code")).toBeInTheDocument();
    expect(container.firstElementChild?.className).toContain("text-sem-emerald-text");
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("renders amber token classes and icon for inferred", () => {
    const { container } = render(
      createElement(SemanticMarker, {
        kind: "inferred",
        label: "Inferred",
        Icon: MockIcon,
      }),
    );

    expect(screen.getByText("Inferred")).toBeInTheDocument();
    expect(container.firstElementChild?.className).toContain("text-sem-amber-text");
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
