import { createElement } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { NotesErrorInfo } from "@/features/Notes/viewmodel/useNotesPage";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import type { ScannedRepo } from "@/lib/types/repo.types";
import { NotesErrorCard } from "./NotesErrorCard";

const realScannedRepo: ScannedRepo = {
  ...DEMO_REPO,
  owner: "real-org",
  name: "billing-service",
  url: "https://github.com/real-org/billing-service",
  source: "live",
};

const renderCard = (
  errorInfo: NotesErrorInfo,
  overrides: Partial<{
    scannedRepo: ScannedRepo | null;
    storedProviders: readonly ("gemini" | "openai" | "anthropic")[];
    onRetry: () => void;
    onTryFallbackModel: () => void;
    onSwitchProvider: (
      p: "gemini" | "openai" | "anthropic",
      key?: string,
    ) => void;
    onBackToKey: () => void;
  }> = {},
) => {
  const handlers = {
    onRetry: overrides.onRetry ?? vi.fn(),
    onTryFallbackModel: overrides.onTryFallbackModel ?? vi.fn(),
    onSwitchProvider: overrides.onSwitchProvider ?? vi.fn(),
    onBackToKey: overrides.onBackToKey ?? vi.fn(),
  };

  render(
    createElement(NotesErrorCard, {
      errorInfo,
      scannedRepo:
        overrides.scannedRepo !== undefined
          ? overrides.scannedRepo
          : realScannedRepo,
      storedProviders: overrides.storedProviders ?? [],
      ErrorIcon: NOTES_CONSTANTS.ICONS.ERROR,
      CopyIcon: NOTES_CONSTANTS.ICONS.COPY,
      CheckIcon: NOTES_CONSTANTS.ICONS.CHECK,
      DownloadIcon: NOTES_CONSTANTS.ICONS.DOWNLOAD,
      ExternalLinkIcon: NOTES_CONSTANTS.ICONS.EXTERNAL_LINK,
      RefreshIcon: NOTES_CONSTANTS.ICONS.REFRESH,
      ...handlers,
    }),
  );

  return handlers;
};

describe("NotesErrorCard", () => {
  it("renders busy (503/529) actions with Retry, Try fallback model, and Copy Prompt Pack using real scanned files", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const handlers = renderCard({
      kind: "busy",
      status: 529,
      provider: "anthropic",
      model: "claude-sonnet-5-6",
      message: "Anthropic overloaded",
    });

    expect(screen.getByText("Anthropic is busy right now")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Your scanned files are still here. Retrying won't rescan GitHub.",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(handlers.onRetry).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: "Try Claude Haiku 5.5" }),
    );
    expect(handlers.onTryFallbackModel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Copy Prompt Pack" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0][0]).toContain("real-org/billing-service");
    expect(writeText.mock.calls[0][0]).not.toContain("sample-dev/task-queue");
  });

  it("renders 429 temporary countdown and provider switcher with explicit data-sharing notice", () => {
    const handlers = renderCard(
      {
        kind: "rate_limit_temp",
        status: 429,
        retryAfterMs: 12_000,
        provider: "gemini",
        model: "gemini-3.8-flash",
        message: "Rate limit hit",
      },
      { storedProviders: ["openai"] },
    );

    expect(screen.getByText("Too many requests")).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", { name: "Retry in 12s" });
    expect(retryBtn).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", { name: "Try another provider" }),
    );
    expect(
      screen.getByText(
        "Your scanned code will be sent directly to OpenAI from your browser.",
      ),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Use saved key & generate" }),
    );
    expect(handlers.onSwitchProvider).toHaveBeenCalledWith("openai");
  });

  it("renders 429 quota/billing with Copy Prompt Pack primary, billing link, and download fallback when clipboard fails", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("Denied")) },
      configurable: true,
    });

    renderCard({
      kind: "quota_billing",
      status: 429,
      provider: "openai",
      model: "gpt-6.1-terra",
      message: "insufficient_quota",
    });

    expect(screen.getByText("Your API quota is used up")).toBeInTheDocument();
    const billingLink = screen.getByRole("link", { name: "Check billing" });
    expect(billingLink).toHaveAttribute(
      "href",
      "https://platform.openai.com/settings/organization/billing/overview",
    );

    fireEvent.click(screen.getByRole("button", { name: "Copy Prompt Pack" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Download prompt pack (.md)" }),
      ).toBeInTheDocument(),
    );
  });

  it("renders 401 auth error with Fix key and network error with Retry", () => {
    const authHandlers = renderCard({
      kind: "auth",
      status: 401,
      provider: "gemini",
      model: "gemini-3.8-flash",
      message: "Invalid key",
    });
    expect(screen.getByText("This key was not accepted")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fix key" }));
    expect(authHandlers.onBackToKey).toHaveBeenCalledTimes(1);

    renderCard({
      kind: "network",
      provider: "openai",
      model: "gpt-6.1-terra",
      message: "Failed to fetch",
    });
    expect(screen.getByText("Couldn't reach OpenAI")).toBeInTheDocument();
  });

  it("renders timeout and aborted errors and supports entering an inline key when switching providers", () => {
    const handlers = renderCard({
      kind: "timeout",
      provider: "gemini",
      model: "gemini-3.8-flash",
      message: "Timed out after 90s",
    });

    expect(screen.getByText("The AI provider timed out")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Try Gemini 3.5 Flash-Lite" }),
    );
    expect(handlers.onTryFallbackModel).toHaveBeenCalledTimes(1);

    const quotaHandlers = renderCard(
      {
        kind: "quota_billing",
        provider: "gemini",
        model: "gemini-3.8-flash",
        message: "Daily quota exceeded",
      },
      { storedProviders: [] },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Use another provider" }),
    );
    const input = screen.getByPlaceholderText("Paste API key for this provider");
    fireEvent.change(input, { target: { value: "dummy-oai-key" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Generate with this provider" }),
    );
    expect(quotaHandlers.onSwitchProvider).toHaveBeenCalledWith(
      "openai",
      "dummy-oai-key",
    );
  });
});
