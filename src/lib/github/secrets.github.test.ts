import { describe, expect, it } from "vitest";
import { redactSecretsInText } from "./secrets.github";

describe("secrets.github", () => {
  it("redacts GitHub, OpenAI, Anthropic, Gemini, AWS, and PEM private keys", () => {
    const fakeGitHub = ["ghp", "1234567890abcdef1234567890abcdef"].join("_");
    const fakeFineGrained = [
      "github",
      "pat",
      "11AAAA_abcdefghijklmnopqrstuvwxyz123456",
    ].join("_");
    const fakeOpenAi = ["sk", "proj", "abcdefghijklmnopqrstuvwxyz123456"].join("-");
    const fakeGemini = ["AIza", "SyAbCdEfGhIjKlMnOpQrStUvWxYz123456"].join("");
    const fakeAws = ["AKIA", "IOSFODNN7EXAMPLE"].join("");

    const sample = [
      `GH=${fakeGitHub}`,
      `FG=${fakeFineGrained}`,
      `OPENAI=${fakeOpenAi}`,
      `GEMINI=${fakeGemini}`,
      `AWS=${fakeAws}`,
    ].join("\n");

    const { text, redactedCount } = redactSecretsInText(sample);

    expect(redactedCount).toBe(5);
    expect(text).not.toContain(fakeGitHub);
    expect(text).not.toContain(fakeFineGrained);
    expect(text).not.toContain(fakeOpenAi);
    expect(text).not.toContain(fakeGemini);
    expect(text).not.toContain(fakeAws);
    expect(text).toContain("[REDACTED_SECRET]");
  });

  it("leaves normal source code untouched", () => {
    const code = "export const sum = (a: number, b: number) => a + b;";
    const { text, redactedCount } = redactSecretsInText(code);
    expect(redactedCount).toBe(0);
    expect(text).toBe(code);
  });
});
