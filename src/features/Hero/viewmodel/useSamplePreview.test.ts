import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSamplePreview } from "./useSamplePreview";

describe("useSamplePreview", () => {
  it("starts hidden and toggles the answer visibility", () => {
    const { result } = renderHook(() => useSamplePreview());

    expect(result.current.isAnswerRevealed).toBe(false);

    act(() => {
      result.current.toggleAnswer();
    });
    expect(result.current.isAnswerRevealed).toBe(true);

    act(() => {
      result.current.toggleAnswer();
    });
    expect(result.current.isAnswerRevealed).toBe(false);
  });
});
