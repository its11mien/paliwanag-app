import type { HowItWorksStep } from "@/features/LandingPage/HowItWorks/model/types/howItWorksView.types";

const STEPS: readonly HowItWorksStep[] = [
  {
    number: "01",
    title: "Paste URL",
    description:
      "Enter any public GitHub repository URL—or add a read-only personal access token for private repos.",
    uiSnippet: "https://github.com/owner/repo",
  },
  {
    number: "02",
    title: "Pick files",
    description:
      "Lockfiles, node_modules, images, and build artifacts are stripped first so you inspect only high-signal source files.",
    uiSnippet: "470 found · 6 selected · 464 excluded",
  },
  {
    number: "03",
    title: "Add your key",
    description:
      "Choose OpenAI, Anthropic, or Gemini directly from your browser—or copy the prompt pack for free.",
    uiSnippet: "Browser localStorage → Provider API",
  },
  {
    number: "04",
    title: "Read and practice",
    description:
      "Study What / How / Why notes with verified file links, trace the data flow, quiz yourself, and export to .docx.",
    uiSnippet: "Found in code · 30s pitch · Download .docx",
  },
] as const;

export const HOW_IT_WORKS_CONSTANTS = {
  SECTION_ID: "how-it-works",
  EYEBROW: "How it works",
  HEADING: "Four steps from repository URL to interview-ready notes.",
  STEPS,
} as const;
