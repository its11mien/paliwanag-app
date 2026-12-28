export const WHAT_YOU_GET_CONSTANTS = {
  SECTION_ID: "what-you-get",
  EYEBROW: "What you get",
  HEADING: "An annotated field guide to your own codebase.",
  SUBTITLE:
    "Every repository scan produces a structured cheat sheet designed to be read in 10 minutes and defended live in a technical interview.",
  SPECIMEN: {
    TLDR_LABEL: "30-second pitch",
    TLDR_TEXT:
      "Paliwanag is a static-export Next.js app that scans a GitHub repository directly in the browser, filters out noise to stay within a 48k-token cap, and calls your chosen AI provider to produce evidence-backed What / How / Why interview notes.",
    TOPIC_LABEL: "What / How / Why",
    TOPIC_TITLE: "Static-first filtering before AI synthesis",
    EVIDENCE_BADGE: "Found in code",
    EVIDENCE_PATH: "src/lib/github/filter.github.ts:310-360",
    TOPIC_BODY:
      "Lockfiles, node_modules, build artifacts, and media are dropped deterministically before any prompt is assembled, keeping model context focused on schemas, routes, and core source files.",
    FLOW_LABEL: "Core data flow",
    FLOW_STEPS: [
      "1. Parse GitHub URL",
      "2. Fetch recursive tree",
      "3. Score & cap to 48k tokens",
      "4. Verify claims against files",
    ] as readonly string[],
    QA_LABEL: "Interview Q&A · Say it in 30 seconds",
    QA_QUESTION: "Why filter files statically before calling the LLM?",
    QA_ANSWER:
      "Lockfiles and build outputs burn tens of thousands of tokens without explaining architecture. Scoring README, schemas, configs, and entry points first keeps costs low and prevents hallucinated claims.",
  },
  CALLOUTS: [
    {
      label: "Evidence-backed",
      text: "Every claim links to the exact file and snippet it came from.",
    },
    {
      label: "Visual + narrated",
      text: "Interactive data-flow diagram paired with step-by-step narration.",
    },
    {
      label: "Practice-ready",
      text: "Hide answers, rehearse 30-second pitches, and export to .docx or Google Docs.",
    },
  ] as const,
} as const;
