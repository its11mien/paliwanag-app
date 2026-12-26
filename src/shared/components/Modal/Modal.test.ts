import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { Modal } from "./Modal";

describe("Modal", () => {
  it("renders nothing when closed", () => {
    render(
      createElement(
        Modal,
        { isOpen: false, onClose: vi.fn(), title: "BYOK Settings" },
        "Modal body",
      ),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders an accessible dialog with title, description, body, and footer when open", () => {
    render(
      createElement(
        Modal,
        {
          isOpen: true,
          onClose: vi.fn(),
          title: "BYOK Settings",
          description: "Keys stay inside your browser.",
          footer: createElement("button", { type: "button" }, "Save"),
        },
        "Configure provider credentials",
      ),
    );

    const dialog = screen.getByRole("dialog", { name: "BYOK Settings" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription("Keys stay inside your browser.");
    expect(
      screen.getByText("Configure provider credentials"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("closes when pressing Escape, clicking the close button, or clicking the backdrop", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      createElement(
        Modal,
        { isOpen: true, onClose, title: "Confirm Reset" },
        "Clear current interview notes?",
      ),
    );

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", { name: UI_CONSTANTS.MODAL_CLOSE_LABEL }),
    );
    expect(onClose).toHaveBeenCalledTimes(2);

    await user.click(screen.getByTestId("modal-backdrop"));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("ignores backdrop clicks when closeOnBackdropClick is false", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      createElement(
        Modal,
        {
          isOpen: true,
          onClose,
          title: "Locked Dialog",
          closeOnBackdropClick: false,
        },
        "Must confirm explicitly.",
      ),
    );

    await user.click(screen.getByTestId("modal-backdrop"));
    expect(onClose).not.toHaveBeenCalled();
  });
});
