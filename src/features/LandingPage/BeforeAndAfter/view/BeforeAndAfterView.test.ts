import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BEFORE_AND_AFTER_CONSTANTS } from "@/features/LandingPage/BeforeAndAfter/model/constants/beforeAndAfterView.constants";
import { BeforeAndAfterView } from "./BeforeAndAfterView";

describe("BeforeAndAfterView", () => {
  it("renders the #before-after section, both comparison cards, and all 6 bullet points", () => {
    render(createElement(BeforeAndAfterView));

    const region = screen.getByRole("region", {
      name: BEFORE_AND_AFTER_CONSTANTS.HEADING,
    });
    expect(region).toHaveAttribute(
      "id",
      BEFORE_AND_AFTER_CONSTANTS.SECTION_ID,
    );

    BEFORE_AND_AFTER_CONSTANTS.CARDS.forEach((card) => {
      expect(
        screen.getByRole("heading", { level: 3, name: card.title }),
      ).toBeInTheDocument();

      card.points.forEach((point) => {
        expect(screen.getByText(point)).toBeInTheDocument();
      });
    });
  });
});
