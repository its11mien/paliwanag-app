import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Input } from "./Input";

describe("Input", () => {
  it("associates its label and hint with the textbox and accepts user typing", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      createElement(Input, {
        label: "GitHub Repository URL",
        hint: "Paste any public GitHub URL",
        placeholder: "https://github.com/owner/repo",
        onChange,
      }),
    );

    const textbox = screen.getByLabelText("GitHub Repository URL");
    expect(textbox).toHaveAccessibleDescription("Paste any public GitHub URL");
    expect(textbox).not.toHaveAttribute("aria-invalid");

    await user.type(textbox, "https://github.com/its11mien/paliwanag-app");

    expect(textbox).toHaveValue("https://github.com/its11mien/paliwanag-app");
    expect(onChange).toHaveBeenCalled();
  });

  it("announces validation errors with role=alert and marks the input invalid", () => {
    render(
      createElement(Input, {
        label: "API Key",
        hint: "Stored locally in your browser",
        error: "API key is required",
        required: true,
        isMonospace: true,
      }),
    );

    const textbox = screen.getByLabelText(/API Key/);
    const alert = screen.getByRole("alert");

    expect(alert).toHaveTextContent("API key is required");
    expect(textbox).toHaveAttribute("aria-invalid", "true");
    expect(textbox).toHaveAccessibleDescription("API key is required");
    expect(
      screen.queryByText("Stored locally in your browser"),
    ).not.toBeInTheDocument();
  });

  it("renders addons and respects the disabled state", async () => {
    const user = userEvent.setup();

    render(
      createElement(Input, {
        label: "Branch",
        disabled: true,
        defaultValue: "main",
        leftAddon: createElement("span", null, "git:"),
        rightAddon: createElement("span", null, "locked"),
      }),
    );

    const textbox = screen.getByLabelText("Branch");
    expect(textbox).toBeDisabled();
    expect(screen.getByText("git:")).toBeInTheDocument();
    expect(screen.getByText("locked")).toBeInTheDocument();

    await user.type(textbox, "develop");
    expect(textbox).toHaveValue("main");
  });
});
