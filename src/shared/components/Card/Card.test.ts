import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card } from "./Card";

describe("Card", () => {
  it("renders header, body, and footer content", () => {
    render(
      createElement(
        Card,
        {
          as: "article",
          header: createElement("h2", null, "What"),
          footer: createElement("span", null, "3 files referenced"),
        },
        createElement("p", null, "Summary of the repository architecture."),
      ),
    );

    expect(screen.getByRole("article")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What" })).toBeInTheDocument();
    expect(
      screen.getByText("Summary of the repository architecture."),
    ).toBeInTheDocument();
    expect(screen.getByText("3 files referenced")).toBeInTheDocument();
  });

  it("renders cleanly without optional header or footer slots", () => {
    render(
      createElement(
        Card,
        { as: "section", "aria-label": "Notes Panel" },
        "Body only",
      ),
    );

    expect(
      screen.getByRole("region", { name: "Notes Panel" }),
    ).toHaveTextContent("Body only");
  });
});
