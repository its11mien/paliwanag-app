import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PRIVACY_CONSTANTS } from "@/features/LandingPage/Privacy/model/constants/privacyView.constants";
import { PrivacyView } from "./PrivacyView";

describe("PrivacyView", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("renders the #privacy section, all 3 privacy cards, and the bottom CTA banner", () => {
    render(createElement(PrivacyView));

    const region = screen.getByRole("region", {
      name: PRIVACY_CONSTANTS.HEADING,
    });
    expect(region).toHaveAttribute("id", PRIVACY_CONSTANTS.SECTION_ID);

    PRIVACY_CONSTANTS.CARDS.forEach((card) => {
      expect(
        screen.getByRole("heading", { level: 3, name: card.title }),
      ).toBeInTheDocument();
      expect(screen.getByText(card.description)).toBeInTheDocument();
    });

    expect(
      screen.getByRole("heading", {
        level: 3,
        name: PRIVACY_CONSTANTS.CTA.HEADING,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(PRIVACY_CONSTANTS.CTA.SUBTITLE),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: PRIVACY_CONSTANTS.CTA.BUTTON_LABEL,
      }),
    ).toBeInTheDocument();
  });

  it("scrolls to and focuses the hero repo URL input when clicking Scan a repo", async () => {
    const user = userEvent.setup();
    const repoInput = document.createElement("input");
    repoInput.type = "url";
    repoInput.scrollIntoView = vi.fn();
    document.body.appendChild(repoInput);

    render(createElement(PrivacyView));

    await user.click(
      screen.getByRole("button", {
        name: PRIVACY_CONSTANTS.CTA.BUTTON_LABEL,
      }),
    );

    expect(repoInput.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "center",
    });
    expect(document.activeElement).toBe(repoInput);
  });
});
