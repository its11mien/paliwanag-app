import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WorkflowStepper } from "./WorkflowStepper";

describe("WorkflowStepper", () => {
  it("renders all 4 workflow steps, marks the active step with aria-current=step, and shows repoLabel", () => {
    render(
      createElement(WorkflowStepper, {
        currentStep: "files",
        repoLabel: "sample-dev/task-queue",
      }),
    );

    expect(
      screen.getByRole("navigation", { name: "Workflow progress" }),
    ).toBeInTheDocument();

    expect(screen.getByText("Repo")).toBeInTheDocument();
    expect(screen.getByText("Files")).toBeInTheDocument();
    expect(screen.getByText("Key")).toBeInTheDocument();
    expect(screen.getByText("Notes")).toBeInTheDocument();

    const activeStep = screen.getByText("Files").closest("[aria-current]");
    expect(activeStep).toHaveAttribute("aria-current", "step");

    expect(screen.getByText("Repo").closest("[aria-current]")).toBeNull();
    expect(screen.getByText("Key").closest("[aria-current]")).toBeNull();
    expect(screen.getByText("Notes").closest("[aria-current]")).toBeNull();

    expect(
      screen.getAllByText("sample-dev/task-queue").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("Sample")).not.toBeInTheDocument();
  });

  it("renders the Sample badge only when isSample is true", () => {
    render(
      createElement(WorkflowStepper, {
        currentStep: "notes",
        repoLabel: "sample-dev/task-queue",
        isSample: true,
      }),
    );

    expect(screen.getAllByText("Sample").length).toBeGreaterThanOrEqual(1);
  });

  it("allows clicking completed steps when onStepClick is provided and keeps upcoming steps non-interactive", async () => {
    const user = userEvent.setup();
    const onStepClick = vi.fn();

    render(
      createElement(WorkflowStepper, {
        currentStep: "key",
        repoLabel: "owner/repo",
        onStepClick,
      }),
    );

    const repoButton = screen.getByRole("button", { name: "Repo" });
    const filesButton = screen.getByRole("button", { name: "Files" });

    expect(
      screen.queryByRole("button", { name: "Key" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Notes" }),
    ).not.toBeInTheDocument();

    await user.click(repoButton);
    await user.click(filesButton);

    expect(onStepClick).toHaveBeenNthCalledWith(1, "repo");
    expect(onStepClick).toHaveBeenNthCalledWith(2, "files");
  });
});
