import { describe, expect, it } from "vitest";
import {
  AI_PROVIDER_MODELS,
  buildGeminiEndpoint,
  getModelDisplayLabel,
  getProviderEndpoint,
  getProviderModelConfig,
} from "./models.ai";

describe("models.ai", () => {
  it("defines primary and fallback models for all three providers", () => {
    expect(AI_PROVIDER_MODELS.openai.primaryModel).toBe("gpt-6.1-terra");
    expect(AI_PROVIDER_MODELS.openai.fallbackModel).toBe("gpt-6-luna");
    expect(AI_PROVIDER_MODELS.anthropic.primaryModel).toBe("claude-sonnet-5-6");
    expect(AI_PROVIDER_MODELS.anthropic.fallbackModel).toBe("claude-haiku-5-5");
    expect(AI_PROVIDER_MODELS.gemini.primaryModel).toBe("gemini-3.8-flash");
    expect(AI_PROVIDER_MODELS.gemini.fallbackModel).toBe("gemini-3.5-flash-lite");
  });

  it("builds provider endpoints cleanly including Gemini model overrides", () => {
    expect(getProviderEndpoint("openai")).toBe(
      "https://api.openai.com/v1/chat/completions",
    );
    expect(getProviderEndpoint("anthropic")).toBe(
      "https://api.anthropic.com/v1/messages",
    );
    expect(getProviderEndpoint("gemini")).toBe(
      buildGeminiEndpoint("gemini-3.8-flash"),
    );
    expect(getProviderEndpoint("gemini", "gemini-3.5-flash-lite")).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
  });

  it("resolves human-friendly labels for primary, fallback, and custom models", () => {
    expect(getModelDisplayLabel("gemini")).toBe("Gemini 3.8 Flash");
    expect(getModelDisplayLabel("gemini", "gemini-3.5-flash-lite")).toBe(
      "Gemini 3.5 Flash-Lite",
    );
    expect(getModelDisplayLabel("openai", "custom-model")).toBe("custom-model");
    expect(getProviderModelConfig("anthropic").billingUrl).toContain(
      "anthropic.com",
    );
  });
});
