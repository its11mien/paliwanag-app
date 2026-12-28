import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  KEY_SETUP_CONSTANTS,
  PROVIDER_KEY_VALIDATION,
  PROVIDER_STORAGE_KEYS,
} from "@/features/KeySetup/model/constants/keySetupView.constants";
import * as pageHook from "@/features/KeySetup/viewmodel/useKeySetupPage";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { KeySetupView } from "./KeySetupView";

vi.mock("@/features/KeySetup/viewmodel/useKeySetupPage");

const LIVE_REPO = { ...DEMO_REPO, source: "live" as const };
const VALID_ANTHROPIC_KEY = "sk-ant-00000000000000000";
const VALID_OPENAI_KEY = "sk-000000000000000000000";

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

  it("shows calm Sample mode panel with Generate sample notes and Use my own key instead", async () => {
    const user = userEvent.setup();
    const onGenerate = vi.fn();
    render(createElement(KeySetupView, { isDemoMode: true, onGenerate }));

    expect(
      screen.getByRole("navigation", { name: "Workflow progress" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("sample-dev/task-queue").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Sample").length).toBeGreaterThanOrEqual(1);

    expect(
      screen.getByText(KEY_SETUP_CONSTANTS.KEY_CARD.SAMPLE_NOTICE),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Gemini API key"),
    ).not.toBeInTheDocument();

    const generateButton = screen.getByRole("button", {
      name: KEY_SETUP_CONSTANTS.KEY_CARD.GENERATE_SAMPLE_LABEL,
    });
    expect(generateButton).toBeEnabled();

    await user.click(generateButton);
    expect(onGenerate).toHaveBeenCalledWith({
      provider: "gemini",
      apiKey: "",
      isSampleMode: true,
    });
  });

  it("validates per-provider keys, disables Generate when invalid, and supports show/clear in BYOK mode", async () => {
    const user = userEvent.setup();
    const onGenerate = vi.fn();
    render(createElement(KeySetupView, { repo: LIVE_REPO, onGenerate }));

    const generateButton = screen.getByRole("button", {
      name: KEY_SETUP_CONSTANTS.KEY_CARD.GENERATE_BUTTON_LABEL,
    });

    expect(generateButton).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /Anthropic/i }));
    const anthropicInput = screen.getByLabelText("Anthropic API key");
    expect(anthropicInput).toBeEnabled();
    expect(anthropicInput).toHaveAttribute("type", "password");

    await user.type(anthropicInput, "invalid-key-000000000000");
    expect(screen.getByRole("alert")).toHaveTextContent(
      PROVIDER_KEY_VALIDATION.anthropic.prefixError,
    );
    expect(generateButton).toBeDisabled();

    await user.click(
      screen.getByRole("button", {
        name: KEY_SETUP_CONSTANTS.KEY_CARD.CLEAR_BUTTON_LABEL,
      }),
    );
    expect(anthropicInput).toHaveValue("");
    expect(
      window.localStorage.getItem(PROVIDER_STORAGE_KEYS.anthropic),
    ).toBeNull();

    await user.type(anthropicInput, VALID_ANTHROPIC_KEY);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(generateButton).toBeEnabled();

    await user.click(
      screen.getByRole("button", {
        name: KEY_SETUP_CONSTANTS.KEY_CARD.SHOW_KEY_LABEL,
      }),
    );
    expect(anthropicInput).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("radio", { name: /OpenAI/i }));
    expect(generateButton).toBeDisabled();

    const openaiInput = screen.getByLabelText("OpenAI API key");
    await user.type(openaiInput, VALID_OPENAI_KEY);
    expect(generateButton).toBeEnabled();

    await user.click(generateButton);
    expect(onGenerate).toHaveBeenCalledWith({
      provider: "openai",
      apiKey: VALID_OPENAI_KEY,
      isSampleMode: false,
    });
  });

  it("copies the prompt pack from the fallback card", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      writable: true,
      configurable: true,
      value: { writeText },
    });

    render(createElement(KeySetupView));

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
