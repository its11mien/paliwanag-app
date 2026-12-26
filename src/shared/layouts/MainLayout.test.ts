import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { MainLayout } from "./MainLayout";

describe("MainLayout", () => {
  it("renders a skip link targeting the main landmark alongside header and footer", () => {
    render(
      createElement(
        MainLayout,
        {
          header: createElement("header", null, "Paliwanag"),
          footer: createElement("footer", null, "Built for static hosting"),
        },
        createElement("h1", null, "Interview Notes"),
      ),
    );

    const skipLink = screen.getByRole("link", {
      name: UI_CONSTANTS.SKIP_TO_CONTENT_LABEL,
    });
    expect(skipLink).toHaveAttribute(
      "href",
      `#${UI_CONSTANTS.SKIP_TO_CONTENT_ID}`,
    );

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", UI_CONSTANTS.SKIP_TO_CONTENT_ID);
    expect(main).toHaveTextContent("Interview Notes");
    expect(screen.getByRole("banner")).toHaveTextContent("Paliwanag");
    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      "Built for static hosting",
    );
  });

  it("omits header and footer landmarks when not provided", () => {
    render(createElement(MainLayout, null, "Standalone content"));

    expect(screen.getByRole("main")).toHaveTextContent("Standalone content");
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument();
  });
});
