import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it("invokes onClick when clicked and defaults to type=button", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(createElement(Button, { onClick }, "Analyze Repo"));

    const button = screen.getByRole("button", { name: "Analyze Repo" });
    expect(button).toHaveAttribute("type", "button");

    await user.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("blocks clicks when disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(createElement(Button, { onClick, disabled: true }, "Generate"));

    const button = screen.getByRole("button", { name: "Generate" });
    expect(button).toBeDisabled();

    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });

  it("shows a loading status, marks aria-busy, and prevents clicks while loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      createElement(
        Button,
        {
          onClick,
          isLoading: true,
          loadingLabel: "Generating notes",
          leftIcon: createElement("span", null, "L"),
          rightIcon: createElement("span", null, "R"),
        },
        "Generate",
      ),
    );

    const button = screen.getByRole("button", { name: /generate/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(
      screen.getByRole("status", { name: "Generating notes" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("L")).not.toBeInTheDocument();
    expect(screen.queryByText("R")).not.toBeInTheDocument();

    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders optional left and right icons when not loading", () => {
    render(
      createElement(
        Button,
        {
          leftIcon: createElement("span", null, "Start"),
          rightIcon: createElement("span", null, "End"),
        },
        "Action",
      ),
    );

    expect(screen.getByText("Start")).toBeInTheDocument();
    expect(screen.getByText("End")).toBeInTheDocument();
  });
});
