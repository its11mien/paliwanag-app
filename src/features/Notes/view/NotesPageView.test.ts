import { createElement } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotesPageView } from "@/features/Notes/view/NotesPageView";
import type { UseNotesPageResult } from "@/features/Notes/viewmodel/useNotesPage";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";

const useNotesPageMock = vi.fn<() => UseNotesPageResult>();

vi.mock("@/features/Notes/viewmodel/useNotesPage", () => ({
  useNotesPage: () => useNotesPageMock(),
}));

describe("NotesPageView", () => {
  const handleStepClick = vi.fn();
  const handleBackToKey = vi.fn();

  beforeEach(() => {
    useNotesPageMock.mockReset();
    handleStepClick.mockReset();
    handleBackToKey.mockReset();
  });

  it("renders loading state while notes are generating", () => {
    useNotesPageMock.mockReturnValue({
      repo: null,
      notes: null,
      isLoading: true,
      error: null,
      handleStepClick,
      handleBackToKey,
    });

    render(createElement(NotesPageView));

    expect(
      screen.getByText(/Synthesizing What \/ How \/ Why interview notes/i),
    ).toBeInTheDocument();
  });

  it("renders error alert and back button when generation fails", () => {
    useNotesPageMock.mockReturnValue({
      repo: null,
      notes: null,
      isLoading: false,
      error: "Invalid AI key",
      handleStepClick,
      handleBackToKey,
    });

    render(createElement(NotesPageView));

    expect(
      screen.getByText("Unable to generate interview notes"),
    ).toBeInTheDocument();
    expect(screen.getByText("Invalid AI key")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Back to AI key setup" }),
    );
    expect(handleBackToKey).toHaveBeenCalledTimes(1);
  });

  it("renders NotesView when repo and notes are ready", () => {
    useNotesPageMock.mockReturnValue({
      repo: DEMO_REPO,
      notes: DEMO_NOTES,
      isLoading: false,
      error: null,
      handleStepClick,
      handleBackToKey,
    });

    render(createElement(NotesPageView));

    expect(
      screen.getByRole("heading", { name: "Interview cheat sheet" }),
    ).toBeInTheDocument();
  });
});
