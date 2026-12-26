import { describe, expect, it } from "vitest";
import { cn } from "./cn.utils";
import type { ClassValue } from "./cn.utils";

describe("cn", () => {
  it("joins multiple non-empty class strings with single spaces", () => {
    const result = cn("bg-primary", "text-primary-foreground", "rounded-lg");

    expect(result).toBe("bg-primary text-primary-foreground rounded-lg");
  });

  it.each<{ name: string; input: ClassValue[]; expected: string }>([
    {
      name: "falsy values",
      input: ["px-4", false, null, undefined, "py-2"],
      expected: "px-4 py-2",
    },
    {
      name: "empty and whitespace strings",
      input: ["", "   ", "font-sans", "  "],
      expected: "font-sans",
    },
    {
      name: "leading and trailing whitespace",
      input: ["  bg-background  ", " text-foreground "],
      expected: "bg-background text-foreground",
    },
    {
      name: "no valid values",
      input: [false, null, undefined, ""],
      expected: "",
    },
  ])("handles $name cleanly", ({ input, expected }) => {
    expect(cn(...input)).toBe(expected);
  });
});
