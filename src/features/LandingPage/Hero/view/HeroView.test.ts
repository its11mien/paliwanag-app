import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HERO_CONSTANTS } from "@/features/LandingPage/Hero/model/constants/heroView.constants";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";
import { HeroView } from "./HeroView";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe("HeroView", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockPush.mockClear();
  });

  it("renders the headline, trust line, form controls, token accordion, and sample preview card", () => {
    render(createElement(HeroView));

    expect(
      screen.getByText(HERO_CONSTANTS.COPY.TRUST_LINE),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: HERO_CONSTANTS.TOP_ROW.DEMO_BUTTON_LABEL,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: HERO_CONSTANTS.COPY.HEADLINE,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(HERO_CONSTANTS.COPY.SUBHEADLINE),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(HERO_CONSTANTS.FORM.REPO_INPUT_PLACEHOLDER),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: HERO_CONSTANTS.FORM.SCAN_BUTTON_LABEL }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(HERO_CONSTANTS.SAMPLE_PREVIEW.REPO_NAME),
    ).toBeInTheDocument();
    expect(
      screen.getByText(HERO_CONSTANTS.SAMPLE_PREVIEW.DECISION_TITLE),
    ).toBeInTheDocument();
    expect(
      screen.getByText(HERO_CONSTANTS.SAMPLE_PREVIEW.FOUND_BADGE),
    ).toBeInTheDocument();
    expect(
      screen.getByText(HERO_CONSTANTS.SAMPLE_PREVIEW.SNIPPET_PATH),
    ).toBeInTheDocument();
    expect(
      screen.getByText(HERO_CONSTANTS.SAMPLE_PREVIEW.QA_QUESTION),
    ).toBeInTheDocument();
  });

  it("shows an accessible inline validation error for invalid URLs and navigates to /files on valid submit", async () => {
    const user = userEvent.setup();
    const onScan = vi.fn();

    render(createElement(HeroView, { onScan }));

    const urlInput = screen.getByLabelText(HERO_CONSTANTS.FORM.REPO_INPUT_LABEL);
    const scanButton = screen.getByRole("button", {
      name: HERO_CONSTANTS.FORM.SCAN_BUTTON_LABEL,
    });

    await user.type(urlInput, "https://gitlab.com/not/github");
    await user.click(scanButton);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(HERO_CONSTANTS.VALIDATION.INVALID_URL_ERROR);
    expect(urlInput).toHaveAttribute("aria-invalid", "true");
    expect(onScan).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();

    await user.clear(urlInput);
    await user.type(urlInput, "https://github.com/sample-dev/task-queue");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(scanButton);
    expect(onScan).toHaveBeenCalledWith({
      repo: {
        owner: "sample-dev",
        repo: "task-queue",
        normalizedUrl: "https://github.com/sample-dev/task-queue",
      },
      token: null,
    });
    expect(mockPush).toHaveBeenCalledWith(
      `${ROUTE_PATHS.FILES}?repo=${encodeURIComponent("https://github.com/sample-dev/task-queue")}`,
    );
  });

  it("expands the private repo token accordion, toggles password visibility, persists, and clears the token", async () => {
    const user = userEvent.setup();

    render(createElement(HeroView));

    const accordionTrigger = screen.getByRole("button", {
      name: HERO_CONSTANTS.TOKEN_ACCORDION.TITLE,
    });
    expect(accordionTrigger).toHaveAttribute("aria-expanded", "false");

    await user.click(accordionTrigger);

    expect(accordionTrigger).toHaveAttribute("aria-expanded", "true");
    const tokenInput = screen.getByLabelText(
      HERO_CONSTANTS.TOKEN_ACCORDION.INPUT_LABEL,
    );
    expect(tokenInput).toHaveAttribute("type", "password");
    expect(
      screen.getByText(HERO_CONSTANTS.TOKEN_ACCORDION.HELPER_NOTE),
    ).toBeInTheDocument();

    await user.type(tokenInput, "test-ui-token");
    expect(
      window.localStorage.getItem(HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT),
    ).toBe("test-ui-token");

    const showToggle = screen.getByRole("button", {
      name: HERO_CONSTANTS.TOKEN_ACCORDION.SHOW_TOKEN_LABEL,
    });
    await user.click(showToggle);
    expect(tokenInput).toHaveAttribute("type", "text");

    const clearButton = screen.getByRole("button", {
      name: HERO_CONSTANTS.TOKEN_ACCORDION.CLEAR_BUTTON_LABEL,
    });
    await user.click(clearButton);

    expect(tokenInput).toHaveValue("");
    expect(tokenInput).toHaveAttribute("type", "password");
    expect(
      window.localStorage.getItem(HERO_CONSTANTS.STORAGE_KEYS.GITHUB_PAT),
    ).toBeNull();
  });

  it("toggles the sample Q&A answer when clicking Tap to reveal", async () => {
    const user = userEvent.setup();

    render(createElement(HeroView));

    expect(
      screen.queryByText(HERO_CONSTANTS.SAMPLE_PREVIEW.QA_ANSWER),
    ).not.toBeInTheDocument();

    const revealButton = screen.getByRole("button", {
      name: HERO_CONSTANTS.SAMPLE_PREVIEW.QA_REVEAL_LABEL,
    });
    expect(revealButton).toHaveAttribute("aria-expanded", "false");

    await user.click(revealButton);

    expect(
      screen.getByText(HERO_CONSTANTS.SAMPLE_PREVIEW.QA_ANSWER),
    ).toBeInTheDocument();

    const hideButton = screen.getByRole("button", {
      name: HERO_CONSTANTS.SAMPLE_PREVIEW.QA_HIDE_LABEL,
    });
    expect(hideButton).toHaveAttribute("aria-expanded", "true");

    await user.click(hideButton);
    expect(
      screen.queryByText(HERO_CONSTANTS.SAMPLE_PREVIEW.QA_ANSWER),
    ).not.toBeInTheDocument();
  });

  it("navigates to /files?mode=demo and triggers onTryDemo when clicking Try the demo", async () => {
    const user = userEvent.setup();
    const onTryDemo = vi.fn();

    render(createElement(HeroView, { onTryDemo }));

    await user.click(
      screen.getByRole("button", {
        name: HERO_CONSTANTS.TOP_ROW.DEMO_BUTTON_LABEL,
      }),
    );

    expect(
      screen.getByLabelText(HERO_CONSTANTS.FORM.REPO_INPUT_LABEL),
    ).toHaveValue(HERO_CONSTANTS.TOP_ROW.DEMO_REPO_URL);
    expect(onTryDemo).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(ROUTE_PATHS.FILES_DEMO);
  });
});
