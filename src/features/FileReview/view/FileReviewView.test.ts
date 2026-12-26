import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FILE_REVIEW_CONSTANTS } from "@/features/FileReview/model/constants/fileReviewView.constants";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { FileReviewView } from "./FileReviewView";

describe("FileReviewView", () => {
  it("renders DEMO_REPO by default with WorkflowStepper, stats, selected files, and context budget", () => {
    render(createElement(FileReviewView));

    expect(
      screen.getByRole("navigation", { name: "Workflow progress" }),
    ).toBeInTheDocument();
    expect(screen.getByText("sample-dev/task-queue")).toBeInTheDocument();
    expect(screen.getByText("Sample")).toBeInTheDocument();

    expect(screen.getByText("470 found")).toBeInTheDocument();
    expect(screen.getByText("6 selected")).toBeInTheDocument();
    expect(screen.getByText("464 excluded")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: FILE_REVIEW_CONSTANTS.SELECTED_LIST.TITLE,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("src/queue/worker.ts")).toBeInTheDocument();
    expect(screen.getByText("README.md")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: FILE_REVIEW_CONSTANTS.BUDGET_CARD.TITLE,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("1,718 / 40,000")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", {
        name: FILE_REVIEW_CONSTANTS.BUDGET_CARD.PROGRESS_ARIA_LABEL,
      }),
    ).toHaveAttribute("aria-valuenow", "4");
  });

  it("expands a selected file row to show signalReason and estimatedTokens", async () => {
    const user = userEvent.setup();
    render(createElement(FileReviewView));

    const readmeRow = screen.getByRole("button", { name: /README\.md/i });
    expect(readmeRow).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByText("Project overview documentation"),
    ).not.toBeInTheDocument();

    await user.click(readmeRow);

    expect(readmeRow).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText("Project overview documentation"),
    ).toBeInTheDocument();
    expect(screen.getByText(/~355/)).toBeInTheDocument();

    await user.click(readmeRow);
    expect(readmeRow).toHaveAttribute("aria-expanded", "false");
  });

  it("toggles the excluded noise accordion to reveal grouped noise categories and sample paths", async () => {
    const user = userEvent.setup();
    render(createElement(FileReviewView));

    const excludedButton = screen.getByRole("button", {
      name: /Excluded \(464\)/i,
    });
    expect(excludedButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Dependencies")).not.toBeInTheDocument();

    await user.click(excludedButton);

    expect(excludedButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Dependencies")).toBeInTheDocument();
    expect(screen.getByText("412 files")).toBeInTheDocument();
    expect(
      screen.getByText("node_modules/pg/lib/client.js"),
    ).toBeInTheDocument();
  });

  it("fires onContinue, onChangeRepo, and onStepClick callbacks", async () => {
    const user = userEvent.setup();
    const onContinue = vi.fn();
    const onChangeRepo = vi.fn();
    const onStepClick = vi.fn();

    render(
      createElement(FileReviewView, {
        repo: DEMO_REPO,
        onContinue,
        onChangeRepo,
        onStepClick,
      }),
    );

    await user.click(
      screen.getByRole("button", {
        name: FILE_REVIEW_CONSTANTS.BUDGET_CARD.CONTINUE_BUTTON_LABEL,
      }),
    );
    expect(onContinue).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", {
        name: FILE_REVIEW_CONSTANTS.BUDGET_CARD.CHANGE_REPO_LABEL,
      }),
    );
    expect(onChangeRepo).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Repo" }));
    expect(onStepClick).toHaveBeenCalledWith("repo");
  });
});
