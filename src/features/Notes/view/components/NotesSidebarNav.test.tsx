import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NOTES_CONSTANTS } from "@/features/Notes/model/constants/notesView.constants";
import type { NotesSectionIconKey } from "@/features/Notes/model/types/notesView.types";
import { NotesSidebarNav } from "./NotesSidebarNav";

const MockIcon = () => createElement("svg", { "aria-hidden": "true" });
const MOCK_SECTION_ICONS: Record<NotesSectionIconKey, typeof MockIcon> = {
  overview: MockIcon,
  stack: MockIcon,
  "data-flow": MockIcon,
  "trade-offs": MockIcon,
  "interview-qas": MockIcon,
};

describe("NotesSidebarNav", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders chapter links, updates progress, and supports the mobile Chapters sheet", () => {
    const onSelectSection = vi.fn();

    render(
      createElement(NotesSidebarNav, {
        entries: NOTES_CONSTANTS.NAV_ENTRIES,
        sectionIcons: MOCK_SECTION_ICONS,
        ariaLabel: "Notes sections",
        activeSection: "stack",
        onSelectSection,
      }),
    );

    expect(screen.getByText("2 / 5")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Data Flow/i }));
    expect(onSelectSection).toHaveBeenCalledWith("data-flow");

    // Open mobile Chapters bottom sheet
    fireEvent.click(
      screen.getByRole("button", { name: NOTES_CONSTANTS.SIDEBAR.CHAPTERS_LABEL }),
    );
    expect(screen.getByRole("dialog")).toBeTruthy();

    // Select an entry from the mobile sheet and confirm it closes
    const sheetButtons = screen.getAllByRole("button", { name: /Trade-Offs/i });
    fireEvent.click(sheetButtons[sheetButtons.length - 1]);
    expect(onSelectSection).toHaveBeenCalledWith("trade-offs");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
