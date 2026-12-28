import { createElement } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FAQ_CONSTANTS } from "@/features/LandingPage/Faq/model/constants/faqView.constants";
import { FaqView } from "./FaqView";

describe("FaqView", () => {
  it("renders all FAQ questions and toggles answers on click", () => {
    render(createElement(FaqView));

    expect(
      screen.getByRole("heading", { name: FAQ_CONSTANTS.HEADING }),
    ).toBeInTheDocument();
    expect(screen.getByText(FAQ_CONSTANTS.ITEMS[0].answer)).toBeInTheDocument();

    const secondButton = screen.getByRole("button", {
      name: FAQ_CONSTANTS.ITEMS[1].question,
    });
    fireEvent.click(secondButton);
    expect(screen.getByText(FAQ_CONSTANTS.ITEMS[1].answer)).toBeInTheDocument();
  });
});
