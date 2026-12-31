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
import { AI_PROVIDER_MODELS } from "@/lib/ai/models.ai";
import type {
  AIProviderId,
  AIProviderOption,
} from "@/features/KeySetup/model/types/keySetupView.types";

const PROVIDERS: readonly AIProviderOption[] = [
  {
    id: "openai",
    name: AI_PROVIDER_MODELS.openai.name,
    models: `${AI_PROVIDER_MODELS.openai.primaryLabel} / ${AI_PROVIDER_MODELS.openai.fallbackLabel}`,
    docsUrl: AI_PROVIDER_MODELS.openai.docsUrl,
    livePlaceholder: "Enter your OpenAI API key",
  },
  {
    id: "anthropic",
    name: AI_PROVIDER_MODELS.anthropic.name,
    models: `${AI_PROVIDER_MODELS.anthropic.primaryLabel} / ${AI_PROVIDER_MODELS.anthropic.fallbackLabel}`,
    docsUrl: AI_PROVIDER_MODELS.anthropic.docsUrl,
    livePlaceholder: "Enter your Anthropic API key",
  },
  {
    id: "gemini",
    name: AI_PROVIDER_MODELS.gemini.name,
    models: `${AI_PROVIDER_MODELS.gemini.primaryLabel} / ${AI_PROVIDER_MODELS.gemini.fallbackLabel}`,
    docsUrl: AI_PROVIDER_MODELS.gemini.docsUrl,
    livePlaceholder: "Enter your Gemini API key",
  },
] as const;

export const PROVIDER_STORAGE_KEYS: Record<AIProviderId, string> = {
  openai: "paliwanag_ai_key_openai",
  anthropic: "paliwanag_ai_key_anthropic",
  gemini: "paliwanag_ai_key_gemini",
};

export interface ProviderKeyValidationRule {
  readonly prefixes: readonly string[];
  readonly prefixError: string;
  readonly warningPrefix?: string;
  readonly warningMessage?: string;
}

export const PROVIDER_KEY_VALIDATION: Record<
  AIProviderId,
  ProviderKeyValidationRule
> = {
  openai: {
    prefixes: ["sk-"],
    prefixError: "OpenAI API keys typically start with sk-",
    warningPrefix: "sk-admin-",
    warningMessage:
      "Note: sk-admin- keys are Admin API keys and cannot call models. Use a standard or project key (sk-proj-...) instead.",
  },
  anthropic: {
    prefixes: ["sk-ant-"],
    prefixError: "Anthropic API keys typically start with sk-ant-",
  },
  gemini: {
    prefixes: ["AQ.", "AIza"],
    prefixError: "Gemini API keys typically start with AQ. or AIza",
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
  if (!rule.prefixes.some((prefix) => trimmed.startsWith(prefix))) {
    return rule.prefixError;
  }

  return null;
};

export const getProviderApiKeyWarning = (
  provider: AIProviderId,
  rawKey: string,
): string | null => {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    return null;
  }

  const rule = PROVIDER_KEY_VALIDATION[provider];
  if (
    rule.warningPrefix &&
    rule.warningMessage &&
    trimmed.startsWith(rule.warningPrefix)
  ) {
    return rule.warningMessage;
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
