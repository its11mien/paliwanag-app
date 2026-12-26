import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as pageHook from "@/features/KeySetup/viewmodel/useKeySetupPage";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import { KeySetupPageView } from "./KeySetupPageView";

vi.mock("@/features/KeySetup/viewmodel/useKeySetupPage");

describe("KeySetupPageView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders KeySetupView wired to useKeySetupPage", () => {
    vi.mocked(pageHook.useKeySetupPage).mockReturnValue({
      repo: DEMO_REPO,
      handleGenerate: vi.fn(),
      handleStepClick: vi.fn(),
    });

    render(createElement(KeySetupPageView));

    expect(screen.getByText("Choose your AI provider")).toBeInTheDocument();
    expect(screen.getByText("sample-dev/task-queue")).toBeInTheDocument();
  });
});
