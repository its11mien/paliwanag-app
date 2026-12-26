import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { CopyButton } from "./CopyButton";

describe("CopyButton", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("copies text, updates its label, and fires onCopied", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    const onCopied = vi.fn();

    Object.defineProperty(navigator, "clipboard", {
      writable: true,
      configurable: true,
      value: { writeText },
    });

    render(
      createElement(CopyButton, {
        text: "# Interview Notes",
        onCopied,
      }),
    );

    const button = screen.getByRole("button", {
      name: UI_CONSTANTS.COPY_DEFAULT_LABEL,
    });
    await user.click(button);

    expect(writeText).toHaveBeenCalledWith("# Interview Notes");
    expect(onCopied).toHaveBeenCalledWith("# Interview Notes");
    expect(
      screen.getByRole("button", { name: UI_CONSTANTS.COPY_SUCCESS_LABEL }),
    ).toBeInTheDocument();
  });

  it("does not fire onCopied when clipboard copy fails", async () => {
    const user = userEvent.setup();
    const onCopied = vi.fn();

    Object.defineProperty(navigator, "clipboard", {
      writable: true,
      configurable: true,
      value: undefined,
    });

    render(
      createElement(CopyButton, {
        text: "failed text",
        onCopied,
      }),
    );

    await user.click(
      screen.getByRole("button", { name: UI_CONSTANTS.COPY_DEFAULT_LABEL }),
    );

    expect(onCopied).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: UI_CONSTANTS.COPY_DEFAULT_LABEL }),
    ).toBeInTheDocument();
  });
});
