import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import type { StatusTone } from "@/shared/types/ui.types";
import { Alert } from "./Alert";

describe("Alert", () => {
  it.each<{ tone: StatusTone; expectedRole: string }>([
    { tone: "info", expectedRole: "status" },
    { tone: "success", expectedRole: "status" },
    { tone: "warning", expectedRole: "alert" },
    { tone: "danger", expectedRole: "alert" },
  ])("uses role=$expectedRole for tone=$tone", ({ tone, expectedRole }) => {
    render(
      createElement(
        Alert,
        { tone, title: "Notice" },
        "Repository analysis updated.",
      ),
    );

    const banner = screen.getByRole(expectedRole);
    expect(banner).toHaveTextContent("Notice");
    expect(banner).toHaveTextContent("Repository analysis updated.");
  });

  it("calls onDismiss when the dismiss button is clicked", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(
      createElement(
        Alert,
        { tone: "danger", onDismiss },
        "Rate limit exceeded.",
      ),
    );

    const dismissButton = screen.getByRole("button", {
      name: UI_CONSTANTS.ALERT_DISMISS_LABEL,
    });
    await user.click(dismissButton);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("does not render a dismiss button when onDismiss is omitted", () => {
    render(createElement(Alert, { tone: "info" }, "Read-only notice"));

    expect(
      screen.queryByRole("button", { name: UI_CONSTANTS.ALERT_DISMISS_LABEL }),
    ).not.toBeInTheDocument();
  });
});
