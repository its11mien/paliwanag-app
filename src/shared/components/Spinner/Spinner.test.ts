import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { Spinner } from "./Spinner";

describe("Spinner", () => {
  it("renders a status landmark with the default accessible label", () => {
    render(createElement(Spinner));

    const status = screen.getByRole("status", {
      name: UI_CONSTANTS.SPINNER_DEFAULT_LABEL,
    });
    expect(status).toBeInTheDocument();
    expect(status).toHaveTextContent(UI_CONSTANTS.SPINNER_DEFAULT_LABEL);
  });

  it("supports a custom accessible label", () => {
    render(createElement(Spinner, { label: "Scanning repository files" }));

    expect(
      screen.getByRole("status", { name: "Scanning repository files" }),
    ).toBeInTheDocument();
  });
});
