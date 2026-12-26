import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "./Badge";

describe("Badge", () => {
  it("renders its label content", () => {
    render(createElement(Badge, { tone: "success" }, "Static Export"));

    expect(screen.getByText("Static Export")).toBeInTheDocument();
  });

  it("renders a decorative dot indicator when withDot is enabled", () => {
    render(createElement(Badge, { tone: "warning", withDot: true }, "BYOK"));

    const badge = screen.getByText("BYOK");
    expect(badge.querySelector("[aria-hidden='true']")).toBeInTheDocument();
  });

  it("omits the decorative dot when withDot is false", () => {
    render(createElement(Badge, { tone: "neutral" }, "TypeScript"));

    const badge = screen.getByText("TypeScript");
    expect(badge.querySelector("[aria-hidden='true']")).not.toBeInTheDocument();
  });
});
