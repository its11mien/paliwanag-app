import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HOW_IT_WORKS_CONSTANTS } from "@/features/LandingPage/HowItWorks/model/constants/howItWorksView.constants";
import { HowItWorksView } from "./HowItWorksView";

describe("HowItWorksView", () => {
  it("renders the #how-it-works section heading and all 3 step cards", () => {
    render(createElement(HowItWorksView));

    const region = screen.getByRole("region", {
      name: HOW_IT_WORKS_CONSTANTS.HEADING,
    });
    expect(region).toHaveAttribute("id", HOW_IT_WORKS_CONSTANTS.SECTION_ID);

    HOW_IT_WORKS_CONSTANTS.STEPS.forEach((step) => {
      expect(
        screen.getByRole("heading", { level: 3, name: step.title }),
      ).toBeInTheDocument();
      expect(screen.getByText(step.number)).toBeInTheDocument();
      expect(screen.getByText(step.description)).toBeInTheDocument();
    });
  });
});
