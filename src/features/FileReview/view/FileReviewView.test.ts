import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FILE_REVIEW_CONSTANTS } from "@/features/FileReview/model/constants/fileReviewView.constants";
import * as pageHook from "@/features/FileReview/viewmodel/useFileReviewPage";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { FileReviewView } from "./FileReviewView";

vi.mock("@/features/FileReview/viewmodel/useFileReviewPage");

describe("FileReviewView", () => {
  const baseHandlers = {
    handleContinue: vi.fn(),
    handleChangeRepo: vi.fn(),
    handleRetryWithToken: vi.fn(),
    handleStepClick: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(pageHook.useFileReviewPage).mockReturnValue({
      repo: DEMO_REPO,
      isDemoMode: false,
      isLoading: false,
      error: null,
      errorCode: null,
      requestedRepoUrl: null,
      ...baseHandlers,
    });
  });

  it("renders a loading state while scanning a live repository", () => {
    vi.mocked(pageHook.useFileReviewPage).mockReturnValue({
      repo: null,
      isDemoMode: false,
      isLoading: true,
      error: null,
      errorCode: null,
      requestedRepoUrl: "https://github.com/vercel/next.js",
      ...baseHandlers,
    });

    render(createElement(FileReviewView));

    expect(
      screen.getByRole("status", { name: "Scanning repository tree" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Scanning repository files/i)).toBeInTheDocument();
  });

  it("renders an error alert when scanning fails and shows inline token recovery on RATE_LIMITED", async () => {
    const user = userEvent.setup();
    vi.mocked(pageHook.useFileReviewPage).mockReturnValue({
      repo: null,
      isDemoMode: false,
      isLoading: false,
      error: "GitHub rate limit reached",
      errorCode: "RATE_LIMITED",
      requestedRepoUrl: "https://github.com/owner/repo",
      ...baseHandlers,
    });

    render(createElement(FileReviewView));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "GitHub rate limit reached",
    );
    const tokenInput = screen.getByLabelText("GitHub personal access token");
    await user.type(tokenInput, "dummy-token-value");
    await user.click(
      screen.getByRole("button", { name: /Retry scan with token/i }),
    );
    expect(baseHandlers.handleRetryWithToken).toHaveBeenCalledWith(
      "dummy-token-value",
      true,
    );
  });

  it("renders DEMO_REPO by default with WorkflowStepper, stats, selected files, and context budget", () => {
    render(createElement(FileReviewView));

    expect(
      screen.getByRole("navigation", { name: "Workflow progress" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("sample-dev/task-queue").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Sample").length).toBeGreaterThanOrEqual(1);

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
    expect(screen.getByText(/1,718 \/ 48,000/)).toBeInTheDocument();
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
      screen.getAllByRole("button", {
        name: FILE_REVIEW_CONSTANTS.BUDGET_CARD.CONTINUE_BUTTON_LABEL,
      })[0],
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
