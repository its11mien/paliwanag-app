import { createElement } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotesView } from "@/features/Notes/view/NotesView";
import type { UseNotesPageResult } from "@/features/Notes/viewmodel/useNotesPage";
import { DEMO_NOTES } from "@/lib/demo/note.demo";
import { DEMO_REPO } from "@/lib/demo/repo.demo";

const copyMock = vi.fn<() => Promise<void>>();
const downloadMock = vi.fn<() => Promise<void>>();
const useNotesPageMock = vi.fn<() => UseNotesPageResult>();

vi.mock("@/lib/export/googleDocs.export", () => ({
  copyNotesForGoogleDocs: () => copyMock(),
}));

vi.mock("@/lib/export/docx.export", () => ({
  downloadNotesAsDocx: () => downloadMock(),
}));

vi.mock("@/features/Notes/viewmodel/useNotesPage", () => ({
  useNotesPage: () => useNotesPageMock(),
}));

describe("NotesView", () => {
  const handleStepClick = vi.fn();
  const handleBackToKey = vi.fn();

  beforeEach(() => {
    copyMock.mockReset();
    downloadMock.mockReset();
    handleStepClick.mockReset();
    handleBackToKey.mockReset();
    useNotesPageMock.mockReturnValue({
      repo: DEMO_REPO,
      notes: DEMO_NOTES,
      isDemoMode: false,
      isLoading: false,
      generationStepIndex: 0,
      attemptInfo: null,
      activeProvider: "gemini",
      activeModelOverride: null,
      error: null,
      errorInfo: null,
      storedProviders: [],
      handleStepClick,
      handleBackToKey,
      handleRegenerate: vi.fn(),
      handleRetry: vi.fn(),
      handleTryFallbackModel: vi.fn(),
      handleSwitchProvider: vi.fn(),
      handleCancelGeneration: vi.fn(),
    });
  });

  it("renders loading state while notes are generating", () => {
    useNotesPageMock.mockReturnValue({
      repo: null,
      notes: null,
      isDemoMode: false,
      isLoading: true,
      generationStepIndex: 1,
      attemptInfo: { attempt: 2, maxAttempts: 3 },
      activeProvider: "gemini",
      activeModelOverride: null,
      error: null,
      errorInfo: null,
      storedProviders: [],
      handleStepClick,
      handleBackToKey,
      handleRegenerate: vi.fn(),
      handleRetry: vi.fn(),
      handleTryFallbackModel: vi.fn(),
      handleSwitchProvider: vi.fn(),
      handleCancelGeneration: vi.fn(),
    });

    render(createElement(NotesView));

    expect(
      screen.getByText("Generating interview notes..."),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Sending context to AI provider...").length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/Attempt 2 of 3/).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("renders error alert and back button when generation fails", () => {
    useNotesPageMock.mockReturnValue({
      repo: DEMO_REPO,
      notes: null,
      isDemoMode: false,
      isLoading: false,
      generationStepIndex: 0,
      attemptInfo: null,
      activeProvider: "gemini",
      activeModelOverride: null,
      error: "Invalid AI key",
      errorInfo: {
        kind: "auth",
        message: "Invalid AI key",
        provider: "gemini",
        model: "gemini-3.8-flash",
      },
      storedProviders: [],
      handleStepClick,
      handleBackToKey,
      handleRegenerate: vi.fn(),
      handleRetry: vi.fn(),
      handleTryFallbackModel: vi.fn(),
      handleSwitchProvider: vi.fn(),
      handleCancelGeneration: vi.fn(),
    });

    render(createElement(NotesView));

    expect(screen.getByText("This key was not accepted")).toBeInTheDocument();
    expect(screen.getByText("Invalid AI key")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Back to AI key setup" }),
    );
    expect(handleBackToKey).toHaveBeenCalledTimes(1);
  });

  it("renders stepper, header card, sidebar nav, and all 5 cheat sheet sections", () => {
    render(createElement(NotesView));

    expect(
      screen.getByRole("navigation", { name: "Workflow progress" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("sample-dev/task-queue").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Sample").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Based on 6 files")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Interview cheat sheet" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("AI can be wrong. Verify before your interview."),
    ).toBeInTheDocument();

    const sidebar = screen.getByRole("navigation", { name: "Notes sections" });
    expect(sidebar).toBeInTheDocument();

    expect(screen.getByText("WHAT")).toBeInTheDocument();
    expect(screen.getByText("HOW")).toBeInTheDocument();
    expect(screen.getByText("WHY")).toBeInTheDocument();
    expect(
      screen.getAllByText("storage and queue").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("API")).toBeInTheDocument();
    expect(screen.getAllByText("Found in code").length).toBeGreaterThanOrEqual(
      1,
    );
    expect(
      screen.getAllByText("Inferred - check this").length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("src/queue/worker.ts").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(DEMO_NOTES.qas[0].question)).toBeInTheDocument();
  });

  it("collapses and expands all sections via the header toggle button", () => {
    render(createElement(NotesView));

    const toggleButton = screen.getByRole("button", { name: /Collapse all/i });
    fireEvent.click(toggleButton);

    expect(
      screen.getByRole("button", { name: /Expand all/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText("WHAT")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Expand all/i }));
    expect(screen.getByText("WHAT")).toBeInTheDocument();
  });

  it("toggles practice mode, reveals Q&A answers, and updates mastery progress", () => {
    render(createElement(NotesView));

    expect(screen.queryByText("Practice progress")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Practice mode/i }));

    expect(screen.getByText("Practice progress")).toBeInTheDocument();
    expect(screen.getByText("0 / 10 Got it")).toBeInTheDocument();

    const revealButtons = screen.getAllByRole("button", {
      name: /Tap to reveal/i,
    });
    expect(revealButtons.length).toBeGreaterThanOrEqual(10);

    fireEvent.click(revealButtons[0]);
    const goDeeperBtn = screen.queryByRole("button", { name: /Go deeper/i });
    if (goDeeperBtn) {
      fireEvent.click(goDeeperBtn);
    }
    const expectedAnswerText = DEMO_NOTES.qas[0].answer.replace(/`/g, "");
    expect(
      screen.getAllByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent === expectedAnswerText,
      ).length,
    ).toBeGreaterThanOrEqual(1);

    // Unreviewed "Got it" starts plain with NO checkmark SVG and neutral styling
    const gotItBtn = screen.getAllByRole("button", { name: /^Got it$/i })[0];
    expect(gotItBtn).toHaveAttribute("aria-pressed", "false");
    expect(gotItBtn.querySelector("svg")).toBeNull();
    expect(gotItBtn.className).not.toContain("bg-sem-emerald-bg");

    // Clicking marks reviewed with checkmark SVG + emerald highlight
    fireEvent.click(gotItBtn);
    expect(screen.getByText("1 / 10 Got it")).toBeInTheDocument();
    expect(gotItBtn).toHaveAttribute("aria-pressed", "true");
    expect(gotItBtn.querySelector("svg")).not.toBeNull();
    expect(gotItBtn.className).toContain("bg-sem-emerald-bg");

    // Clicking "Review again" clears mastered state cleanly
    fireEvent.click(
      screen.getAllByRole("button", { name: /Review again/i })[0],
    );
    expect(screen.getByText("0 / 10 Got it")).toBeInTheDocument();
    expect(gotItBtn).toHaveAttribute("aria-pressed", "false");
    expect(gotItBtn.querySelector("svg")).toBeNull();
  });

  it("triggers Google Docs copy and .docx download handlers", async () => {
    copyMock.mockResolvedValueOnce(undefined);
    downloadMock.mockResolvedValueOnce(undefined);

    render(createElement(NotesView));

    fireEvent.click(
      screen.getByRole("button", { name: /Copy for Google Docs/i }),
    );
    await waitFor(() => {
      expect(screen.getByText("Copied!")).toBeInTheDocument();
    });
    expect(copyMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Download \.docx/i }));
    await waitFor(() => {
      expect(downloadMock).toHaveBeenCalledTimes(1);
    });
  });

  it("hides missing sections and their nav entries when optional notes data is absent", () => {
    const partialNotes = {
      repoFullName: "minimal/partial-repo",
      generatedAt: "2026-12-28T00:00:00.000Z",
      provider: "openai" as const,
      source: "live" as const,
      sections: [DEMO_NOTES.sections[0], DEMO_NOTES.sections[1]],
      qas: DEMO_NOTES.qas.slice(0, 2),
    };

    render(
      createElement(NotesView, {
        notes: partialNotes,
        isDemoMode: false,
      }),
    );

    expect(screen.queryByText("Decisions")).not.toBeInTheDocument();
    expect(screen.queryByText("Trade-Offs & Decisions")).not.toBeInTheDocument();
    expect(screen.queryByText("Glossary")).not.toBeInTheDocument();
    expect(screen.queryByText("Gaps and caveats")).not.toBeInTheDocument();
  });
});
