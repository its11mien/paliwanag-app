import {
  FiCheck,
  FiCompass,
  FiCopy,
  FiExternalLink,
  FiEye,
  FiEyeOff,
  FiShield,
} from "react-icons/fi";
import { HiSparkles } from "react-icons/hi";
import type {
  AIProviderId,
  AIProviderOption,
} from "@/features/KeySetup/model/types/keySetupView.types";

const PROVIDERS: readonly AIProviderOption[] = [
  {
    id: "openai",
    name: "OpenAI",
    models: "GPT-4o mini / GPT-4.1 mini",
    docsUrl: "https://platform.openai.com/api-keys",
    livePlaceholder: "Enter your OpenAI API key",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    models: "Claude Sonnet 4",
    docsUrl: "https://console.anthropic.com/settings/keys",
    livePlaceholder: "Enter your Anthropic API key",
  },
  {
    id: "gemini",
    name: "Gemini",
    models: "Gemini 2.5 Flash",
    docsUrl: "https://aistudio.google.com/apikey",
    livePlaceholder: "Enter your Gemini API key",
  },
] as const;

export const PROVIDER_STORAGE_KEYS: Record<AIProviderId, string> = {
  openai: "paliwanag_ai_key_openai",
  anthropic: "paliwanag_ai_key_anthropic",
  gemini: "paliwanag_ai_key_gemini",
};

export interface ProviderKeyValidationRule {
  readonly prefix: string;
  readonly minLength: number;
  readonly prefixError: string;
  readonly lengthError: string;
}

export const PROVIDER_KEY_VALIDATION: Record<
  AIProviderId,
  ProviderKeyValidationRule
> = {
  openai: {
    prefix: "sk-",
    minLength: 20,
    prefixError: "OpenAI API keys usually start with sk-",
    lengthError: "OpenAI API keys must be at least 20 characters",
  },
  anthropic: {
    prefix: "sk-ant-",
    minLength: 20,
    prefixError: "Anthropic API keys usually start with sk-ant-",
    lengthError: "Anthropic API keys must be at least 20 characters",
  },
  gemini: {
    prefix: "AIza",
    minLength: 20,
    prefixError: "Gemini API keys usually start with AIza",
    lengthError: "Gemini API keys must be at least 20 characters",
  },
};

export const validateProviderApiKey = (
  provider: AIProviderId,
  rawKey: string,
): string | null => {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    return null;
  }

  const rule = PROVIDER_KEY_VALIDATION[provider];
  if (!trimmed.startsWith(rule.prefix)) {
    return rule.prefixError;
  }

  if (trimmed.length < rule.minLength) {
    return rule.lengthError;
  }

  return null;
};

export const KEY_SETUP_CONSTANTS = {
  DEFAULT_PROVIDER: "gemini" as AIProviderId,
  PROVIDERS,
  HEADER: {
    HEADING: "Choose your AI provider",
    SUBTITLE_PREFIX: "Bring your own key, or ",
    SUBTITLE_EMPHASIS:
      "click Generate notes below with the key field empty for the Sample.",
    TAKE_TOUR_LABEL: "Take the tour",
  },
  PROVIDER_GROUP_ARIA_LABEL: "AI provider options",
  KEY_CARD: {
    LABEL_SUFFIX: "API key",
    DOCS_LINK_LABEL: "How to get a key",
    SAMPLE_NOTICE: "You are in Sample mode: no key needed",
    SAMPLE_DESCRIPTION:
      "Explore the real sample notes immediately without adding an API key.",
    GENERATE_SAMPLE_LABEL: "Generate sample notes",
    USE_OWN_KEY_LABEL: "Use my own key instead",
    BACK_TO_SAMPLE_LABEL: "Back to Sample mode",
    STORED_LOCALLY_HINT: "Stored only in this browser",
    VALIDATED_PREFIX: "Key format looks valid · ",
    SHOW_KEY_LABEL: "Show API key",
    HIDE_KEY_LABEL: "Hide API key",
    GENERATE_BUTTON_LABEL: "Generate notes",
    CLEAR_BUTTON_LABEL: "Clear stored key",
    MISSING_KEY_ERROR_SUFFIX:
      "API key is required to generate notes for a live repository.",
  },
  PRIVACY_CALLOUT: {
    TEXT: "Your key is saved only in this browser and sent straight to your AI provider. Your provider may charge you.",
  },
  NO_KEY_FALLBACK: {
    TITLE: "No key?",
    DESCRIPTION:
      "Copy the filtered prompt pack for any chat app, or join the hosted pass waitlist.",
    COPY_PROMPT_LABEL: "Copy prompt pack",
    COPIED_PROMPT_LABEL: "Copied prompt pack",
    WAITLIST_BUTTON_LABEL: "Join the $9 waitlist",
    WAITLIST_CONFIRMED_NOTE:
      "Hosted $9 interview pass waitlist is opening soon — check back shortly.",
  },
  LOADING_OVERLAY: {
    TITLE: "Generating interview notes...",
    SUBTITLE: "Usually takes a few seconds",
    STEPS: [
      "Filtering high-signal files...",
      "Sending context to AI provider...",
      "Building Data Flow diagram...",
    ] as readonly string[],
  },
  ICONS: {
    TOUR: FiCompass,
    SHIELD: FiShield,
    EXTERNAL_LINK: FiExternalLink,
    EYE: FiEye,
    EYE_OFF: FiEyeOff,
    GENERATE: HiSparkles,
    CHECK: FiCheck,
    COPY: FiCopy,
  },
} as const;
