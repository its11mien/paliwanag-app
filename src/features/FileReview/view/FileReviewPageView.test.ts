import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as pageHook from "@/features/FileReview/viewmodel/useFileReviewPage";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { FileReviewPageView } from "./FileReviewPageView";

vi.mock("@/features/FileReview/viewmodel/useFileReviewPage");

describe("FileReviewPageView", () => {
  const baseHandlers = {
    handleContinue: vi.fn(),
    handleChangeRepo: vi.fn(),
    handleStepClick: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders a loading state while scanning a live repository", () => {
    vi.mocked(pageHook.useFileReviewPage).mockReturnValue({
      repo: null,
      isLoading: true,
      error: null,
      requestedRepoUrl: "https://github.com/vercel/next.js",
      ...baseHandlers,
    });

    render(createElement(FileReviewPageView));

    expect(
      screen.getByRole("status", { name: "Scanning repository tree" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Scanning repository files/i)).toBeInTheDocument();
  });

  it("renders an error alert when scanning fails", () => {
    vi.mocked(pageHook.useFileReviewPage).mockReturnValue({
      repo: null,
      isLoading: false,
      error: "Repository not found",
      requestedRepoUrl: "https://github.com/missing/repo",
      ...baseHandlers,
    });

    render(createElement(FileReviewPageView));

    expect(screen.getByRole("alert")).toHaveTextContent("Repository not found");
    expect(
      screen.getByRole("button", { name: "Change repo" }),
    ).toBeInTheDocument();
  });

  it("renders FileReviewView when repository data is ready", () => {
    vi.mocked(pageHook.useFileReviewPage).mockReturnValue({
      repo: DEMO_REPO,
      isLoading: false,
      error: null,
      requestedRepoUrl: null,
      ...baseHandlers,
    });

    render(createElement(FileReviewPageView));

    expect(screen.getByText("sample-dev/task-queue")).toBeInTheDocument();
    expect(screen.getByText("Selected files")).toBeInTheDocument();
  });
});
