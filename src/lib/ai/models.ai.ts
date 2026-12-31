import type { AiProvider } from "@/lib/types/byok.types";

export interface ProviderModelConfig {
  readonly id: AiProvider;
  readonly name: string;
  readonly primaryModel: string;
  readonly primaryLabel: string;
  readonly fallbackModel: string;
  readonly fallbackLabel: string;
  readonly endpoint: string;
  readonly docsUrl: string;
  readonly billingUrl: string;
}

export const PROMPT_VERSION = "v2";

export const GEMINI_API_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

export const buildGeminiEndpoint = (modelId: string): string =>
  `${GEMINI_API_BASE_URL}/${encodeURIComponent(modelId)}:generateContent`;

/**
 * Single source of truth for all AI provider model IDs, labels, endpoints,
 * and billing/key documentation links. Never hardcode model IDs in request code.
 */
export const AI_PROVIDER_MODELS: Readonly<Record<AiProvider, ProviderModelConfig>> = {
  openai: {
    id: "openai",
    name: "OpenAI",
    primaryModel: "gpt-6.1-terra",
    primaryLabel: "GPT-6.1 Terra",
    fallbackModel: "gpt-6-luna",
    fallbackLabel: "GPT-6 Luna",
    endpoint: "https://api.openai.com/v1/chat/completions",
    docsUrl: "https://platform.openai.com/api-keys",
    billingUrl: "https://platform.openai.com/settings/organization/billing/overview",
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic",
    primaryModel: "claude-sonnet-5-6",
    primaryLabel: "Claude Sonnet 5.6",
    fallbackModel: "claude-haiku-5-5",
    fallbackLabel: "Claude Haiku 5.5",
    endpoint: "https://api.anthropic.com/v1/messages",
    docsUrl: "https://console.anthropic.com/settings/keys",
    billingUrl: "https://console.anthropic.com/settings/billing",
  },
  gemini: {
    id: "gemini",
    name: "Gemini",
    primaryModel: "gemini-3.8-flash",
    primaryLabel: "Gemini 3.8 Flash",
    fallbackModel: "gemini-3.5-flash-lite",
    fallbackLabel: "Gemini 3.5 Flash-Lite",
    endpoint: buildGeminiEndpoint("gemini-3.8-flash"),
    docsUrl: "https://aistudio.google.com/apikey",
    billingUrl: "https://aistudio.google.com/app/plan_information",
  },
};

export const getProviderModelConfig = (
  provider: AiProvider,
): ProviderModelConfig => AI_PROVIDER_MODELS[provider];

export const getProviderEndpoint = (
  provider: AiProvider,
  modelId?: string,
): string => {
  const config = AI_PROVIDER_MODELS[provider];
  if (provider === "gemini") {
    return buildGeminiEndpoint(modelId ?? config.primaryModel);
  }
  return config.endpoint;
};

export const getModelDisplayLabel = (
  provider: AiProvider,
  modelId?: string,
): string => {
  const config = AI_PROVIDER_MODELS[provider];
  if (!modelId || modelId === config.primaryModel) {
    return config.primaryLabel;
  }
  if (modelId === config.fallbackModel) {
    return config.fallbackLabel;
  }
  return modelId;
};
