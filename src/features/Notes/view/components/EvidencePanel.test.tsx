import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EvidencePanel } from "./EvidencePanel";

const MockIcon = () => createElement("svg", { "aria-hidden": "true" });

describe("EvidencePanel", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders nothing when evidence is null", () => {
    const { container } = render(
      createElement(EvidencePanel, {
        evidence: null,
        repoFullName: "owner/repo",
        foundInCodeLabel: "Found in code",
        inferredLabel: "Inferred",
        CloseIcon: MockIcon,
        ExternalLinkIcon: MockIcon,
        CodeIcon: MockIcon,
        onClose: vi.fn(),
      }),
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders full evidence details, line range, snippet, and GitHub permalink", () => {
    const onClose = vi.fn();

    render(
      createElement(EvidencePanel, {
        evidence: {
          title: "Atomic Job Claim",
          tag: "found_in_code",
          fileRef: "/src/queue/worker.ts",
          lineStart: 12,
          lineEnd: 24,
          summary: "Claims jobs using SKIP LOCKED.",
          snippet: "SELECT * FROM jobs FOR UPDATE SKIP LOCKED;",
        },
        repoFullName: "owner/repo",
        commitSha: "abc1234",
        foundInCodeLabel: "Found in code",
        inferredLabel: "Inferred",
        CloseIcon: MockIcon,
        ExternalLinkIcon: MockIcon,
        CodeIcon: MockIcon,
        onClose,
      }),
    );

    expect(screen.getByText("Atomic Job Claim")).toBeTruthy();
    expect(screen.getByText("Found in code")).toBeTruthy();
    expect(screen.getByText("L12–L24")).toBeTruthy();
    expect(screen.getByText("Claims jobs using SKIP LOCKED.")).toBeTruthy();
    expect(screen.getByText("SELECT * FROM jobs FOR UPDATE SKIP LOCKED;")).toBeTruthy();

    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe(
      "https://github.com/owner/repo/blob/abc1234/src/queue/worker.ts#L12-L24",
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("handles inferred badge, single line number, branch fallback, and rejects unsafe paths", () => {
    const { rerender } = render(
      createElement(EvidencePanel, {
        evidence: {
          title: "Single Line Evidence",
          tag: "inferred",
          fileRef: "src/app.ts",
          lineStart: 5,
        },
        repoFullName: "owner/repo",
        branch: "develop",
        foundInCodeLabel: "Found in code",
        inferredLabel: "Inferred",
        CloseIcon: MockIcon,
        ExternalLinkIcon: MockIcon,
        CodeIcon: MockIcon,
        onClose: vi.fn(),
      }),
    );

    expect(screen.getByText("Inferred")).toBeTruthy();
    expect(screen.getByText("L5")).toBeTruthy();
    expect(screen.getByRole("link").getAttribute("href")).toBe(
      "https://github.com/owner/repo/blob/develop/src/app.ts#L5",
    );

    // Unsafe repo name -> no GitHub link
    rerender(
      createElement(EvidencePanel, {
        evidence: {
          title: "Unsafe Repo",
          tag: "inferred",
          fileRef: "src/app.ts",
        },
        repoFullName: "invalid repo name",
        foundInCodeLabel: "Found in code",
        inferredLabel: "Inferred",
        CloseIcon: MockIcon,
        ExternalLinkIcon: MockIcon,
        CodeIcon: MockIcon,
        onClose: vi.fn(),
      }),
    );
    expect(screen.queryByRole("link")).toBeNull();

    // Path traversal or protocol scheme -> no GitHub link
    rerender(
      createElement(EvidencePanel, {
        evidence: {
          title: "Traversal Path",
          tag: "inferred",
          fileRef: "../secret.env",
        },
        repoFullName: "owner/repo",
        foundInCodeLabel: "Found in code",
        inferredLabel: "Inferred",
        CloseIcon: MockIcon,
        ExternalLinkIcon: MockIcon,
        CodeIcon: MockIcon,
        onClose: vi.fn(),
      }),
    );
    expect(screen.queryByRole("link")).toBeNull();
  });
});
