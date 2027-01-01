import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageLoading } from "./PageLoading";

describe("PageLoading", () => {
  it("renders files, key, and notes variants with their accessible loading label", () => {
    const variants = [
      { variant: "files" as const, label: "Loading repository files..." },
      { variant: "key" as const, label: "Loading AI provider setup..." },
      { variant: "notes" as const, label: "Loading interview notes..." },
    ];

    for (const item of variants) {
      const { unmount } = render(
        <PageLoading label={item.label} variant={item.variant} />,
      );
      expect(screen.getAllByText(item.label).length).toBeGreaterThanOrEqual(1);
      unmount();
    }
  });
});
