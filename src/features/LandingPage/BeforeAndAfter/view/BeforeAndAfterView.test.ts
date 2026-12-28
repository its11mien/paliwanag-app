import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BEFORE_AND_AFTER_CONSTANTS } from "@/features/LandingPage/BeforeAndAfter/model/constants/beforeAndAfterView.constants";
import { BeforeAndAfterView } from "./BeforeAndAfterView";

describe("BeforeAndAfterView", () => {
  it("renders the evidence explanation and comparison table", () => {
    render(createElement(BeforeAndAfterView));

    const region = screen.getByRole("region", {
      name: BEFORE_AND_AFTER_CONSTANTS.HEADING,
    });
    expect(region).toHaveAttribute(
      "id",
      BEFORE_AND_AFTER_CONSTANTS.SECTION_ID,
    );

    expect(
      screen.getByText(BEFORE_AND_AFTER_CONSTANTS.FOUND_DESCRIPTION),
    ).toBeInTheDocument();
    expect(
      screen.getByText(BEFORE_AND_AFTER_CONSTANTS.INFERRED_DESCRIPTION),
    ).toBeInTheDocument();

    BEFORE_AND_AFTER_CONSTANTS.ROWS.forEach((row) => {
      expect(screen.getByText(row.aspect)).toBeInTheDocument();
      expect(screen.getByText(row.chatPaste)).toBeInTheDocument();
      expect(screen.getByText(row.paliwanag)).toBeInTheDocument();
    });
  });
});
