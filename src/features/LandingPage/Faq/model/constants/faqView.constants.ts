import { FiChevronDown, FiChevronUp } from "react-icons/fi";

export interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: "what-repos",
    question: "What GitHub repositories work with Paliwanag?",
    answer:
      "Any public or private GitHub repository containing readable source code (TypeScript, JavaScript, Python, Go, Rust, Java, Ruby, PHP, SQL, Markdown, and config files). Monorepos and large repos are automatically prioritized to fit the token budget.",
  },
  {
    id: "private-repos",
    question: "Can I scan private repositories?",
    answer:
      "Yes. Expand 'Private repo? Add a token' on the home page and paste a read-only GitHub personal access token. It is stored only in your browser's localStorage and sent directly to api.github.com.",
  },
  {
    id: "cost",
    question: "What does Paliwanag cost?",
    answer:
      "Paliwanag itself is free and open source. You bring your own API key (BYOK), so you only pay your chosen provider (OpenAI, Anthropic, or Gemini) for the tokens you send—typically a few cents per repository scan.",
  },
  {
    id: "providers",
    question: "Which AI providers are supported?",
    answer:
      "OpenAI (GPT-4o mini), Anthropic (Claude 3.5 Sonnet), and Google Gemini (Gemini 3.5 Flash-Lite). You can also copy the filtered prompt pack for free and paste it into any chat app without an API key.",
  },
  {
    id: "limits",
    question: "What are the size limits and GitHub rate limits?",
    answer:
      "High-signal files are capped at 48,000 tokens per scan so prompts stay fast and focused. Unauthenticated GitHub API requests are limited to 60/hour per IP; adding a personal access token raises that to 5,000/hour.",
  },
  {
    id: "accuracy",
    question: "How accurate are the generated notes?",
    answer:
      "Every claim marked 'Found in code' is checked against the actual fetched files and snippets after generation. Claims that cannot be verified in the fetched code are downgraded to 'Inferred — check this' so you know what to double-check.",
  },
  {
    id: "trust",
    question: "Can I trust the answers in a real interview?",
    answer:
      "Use Paliwanag as a structured study guide, not a script to memorize blindly. Always click the cited file paths and verify inferred trade-offs against your own experience before walking into the room.",
  },
  {
    id: "self-host",
    question: "Can I self-host Paliwanag?",
    answer:
      "Yes. Paliwanag builds to a static Next.js export (out/) with zero backend servers or databases, so you can host it on Cloudflare Pages, Vercel, GitHub Pages, or any static file server.",
  },
] as const;

export const FAQ_CONSTANTS = {
  SECTION_ID: "faq",
  EYEBROW: "FAQ",
  HEADING: "Common questions",
  ITEMS: FAQ_ITEMS,
  ICONS: {
    CHEVRON_DOWN: FiChevronDown,
    CHEVRON_UP: FiChevronUp,
  },
} as const;
