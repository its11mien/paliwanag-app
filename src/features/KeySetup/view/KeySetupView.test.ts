import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  KEY_SETUP_CONSTANTS,
  PROVIDER_STORAGE_KEYS,
} from "@/features/KeySetup/model/constants/keySetupView.constants";
import * as pageHook from "@/features/KeySetup/viewmodel/useKeySetupPage";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { KeySetupView } from "./KeySetupView";

vi.mock("@/features/KeySetup/viewmodel/useKeySetupPage");

describe("KeySetupView", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(pageHook.useKeySetupPage).mockReturnValue({
      repo: DEMO_REPO,
      isDemoMode: false,
      handleGenerate: vi.fn(),
      handleStepClick: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the stepper, provider options with Gemini selected by default, privacy callout, and fallback card", () => {
    render(createElement(KeySetupView));

    expect(
      screen.getByRole("navigation", { name: "Workflow progress" }),
    ).toBeInTheDocument();
    expect(screen.getByText("sample-dev/task-queue")).toBeInTheDocument();
    expect(screen.getByText("Sample")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: KEY_SETUP_CONSTANTS.HEADER.HEADING,
      }),
    ).toBeInTheDocument();

    const geminiRadio = screen.getByRole("radio", { name: /Gemini/i });
    const openaiRadio = screen.getByRole("radio", { name: /OpenAI/i });
    const anthropicRadio = screen.getByRole("radio", { name: /Anthropic/i });

    expect(geminiRadio).toHaveAttribute("aria-checked", "true");
    expect(openaiRadio).toHaveAttribute("aria-checked", "false");
    expect(anthropicRadio).toHaveAttribute("aria-checked", "false");

    expect(
      screen.getByText(KEY_SETUP_CONSTANTS.PRIVACY_CALLOUT.TEXT),
    ).toBeInTheDocument();
    expect(
      screen.getByText(KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.TITLE),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.COPY_PROMPT_LABEL,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.WAITLIST_BUTTON_LABEL,
      }),
    ).toBeInTheDocument();
  });

  it("switches providers, toggles password visibility, and clears the stored key", async () => {
    const user = userEvent.setup();
    render(createElement(KeySetupView));

    await user.click(screen.getByRole("radio", { name: /Anthropic/i }));

    expect(screen.getByRole("radio", { name: /Anthropic/i })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    const keyInput = screen.getByLabelText("Anthropic API key");
    expect(keyInput).toHaveAttribute("type", "password");

    await user.type(keyInput, "test-anthropic-placeholder");
    expect(window.localStorage.getItem(PROVIDER_STORAGE_KEYS.anthropic)).toBe(
      "test-anthropic-placeholder",
    );

    await user.click(
      screen.getByRole("button", {
        name: KEY_SETUP_CONSTANTS.KEY_CARD.SHOW_KEY_LABEL,
      }),
    );
    expect(keyInput).toHaveAttribute("type", "text");

    await user.click(
      screen.getByRole("button", {
        name: KEY_SETUP_CONSTANTS.KEY_CARD.CLEAR_BUTTON_LABEL,
      }),
    );

    expect(keyInput).toHaveValue("");
    expect(keyInput).toHaveAttribute("type", "password");
    expect(
      window.localStorage.getItem(PROVIDER_STORAGE_KEYS.anthropic),
    ).toBeNull();
  });

  it("generates notes with an empty key in Sample mode and copies the prompt pack", async () => {
    const user = userEvent.setup();
    const onGenerate = vi.fn();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      writable: true,
      configurable: true,
      value: { writeText },
    });

    render(createElement(KeySetupView, { onGenerate }));

    await user.click(
      screen.getByRole("button", {
        name: KEY_SETUP_CONSTANTS.KEY_CARD.GENERATE_BUTTON_LABEL,
      }),
    );

    expect(onGenerate).toHaveBeenCalledWith({
      provider: "gemini",
      apiKey: "",
      isSampleMode: true,
    });

    await user.click(
      screen.getByRole("button", {
        name: KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.COPY_PROMPT_LABEL,
      }),
    );

    expect(
      screen.getByRole("button", {
        name: KEY_SETUP_CONSTANTS.NO_KEY_FALLBACK.COPIED_PROMPT_LABEL,
      }),
    ).toBeInTheDocument();
  });
});
