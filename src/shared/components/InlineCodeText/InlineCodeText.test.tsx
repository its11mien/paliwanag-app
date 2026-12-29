import { cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { InlineCodeText } from "./InlineCodeText";

describe("InlineCodeText", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders plain text unchanged when no backticks are present", () => {
    const { container } = render(
      createElement(InlineCodeText, { text: "Plain technical explanation." }),
    );
    expect(container.textContent).toBe("Plain technical explanation.");
    expect(container.querySelector("code")).toBeNull();
  });

  it("renders inline backticked spans as <code> elements without literal backticks", () => {
    const { container } = render(
      createElement(InlineCodeText, {
        text: "Workers claim rows with `FOR UPDATE SKIP LOCKED` in `worker.ts`.",
      }),
    );

    const codeNodes = container.querySelectorAll("code");
    expect(codeNodes).toHaveLength(2);
    expect(codeNodes[0]?.textContent).toBe("FOR UPDATE SKIP LOCKED");
    expect(codeNodes[1]?.textContent).toBe("worker.ts");
    expect(container.textContent).toBe(
      "Workers claim rows with FOR UPDATE SKIP LOCKED in worker.ts.",
    );
  });

  it("preserves unmatched backticks safely as plain text", () => {
    const { container } = render(
      createElement(InlineCodeText, { text: "Unmatched `backtick stays safe" }),
    );
    expect(container.querySelector("code")).toBeNull();
    expect(container.textContent).toBe("Unmatched `backtick stays safe");
  });
});
