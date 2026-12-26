import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FOOTER_CONSTANTS } from "@/features/Footer/model/constants/footerView.constants";
import { FooterView } from "./FooterView";

describe("FooterView", () => {
  it("renders the footer links, copyright, developer credit, and oversized wordmark", () => {
    render(createElement(FooterView));

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();

    expect(
      screen.getByRole("navigation", { name: FOOTER_CONSTANTS.NAV_ARIA_LABEL }),
    ).toBeInTheDocument();

    FOOTER_CONSTANTS.NAV_ITEMS.forEach((item) => {
      const link = screen.getByRole("link", { name: item.label });
      expect(link).toHaveAttribute("href", item.href);
    });

    expect(screen.getByText(FOOTER_CONSTANTS.COPYRIGHT)).toBeInTheDocument();
    expect(screen.getByText(FOOTER_CONSTANTS.DEVELOPED_BY)).toBeInTheDocument();

    const brandLink = screen.getByRole("link", {
      name: FOOTER_CONSTANTS.BRAND.ARIA_LABEL,
    });
    expect(brandLink).toHaveAttribute("href", FOOTER_CONSTANTS.BRAND.HREF);
    expect(brandLink).toHaveTextContent(FOOTER_CONSTANTS.BRAND.WORDMARK);
  });
});
