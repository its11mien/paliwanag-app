export type DemoTourRoute = "/files" | "/key" | "/notes";

export interface DemoTourStep {
  readonly id: string;
  readonly route: DemoTourRoute;
  readonly target: string;
  readonly title: string;
  readonly description: string;
}

export const DEMO_TOUR_STEPS: readonly DemoTourStep[] = [
  {
    id: "file-filtering",
    route: "/files",
    target: '[data-tour="file-filtering"]',
    title: "Static-First File Filtering & Token Budget",
    description:
      "Paliwanag strips noise like node_modules and lockfiles before anything reaches AI, keeping only high-signal source files inside your token budget.",
  },
  {
    id: "key-setup",
    route: "/key",
    target: '[data-tour="key-setup"]',
    title: "BYOK vs. Sample Mode",
    description:
      "For real repositories, bring your own API key directly from your browser. In Sample mode, no key is required—just click Generate notes to preview the cheat sheet.",
  },
  {
    id: "breakdown-sections",
    route: "/notes",
    target: '[data-tour="breakdown-sections"]',
    title: "What / How / Why Breakdown",
    description:
      "Expand or collapse each section to review what the repository does, how the architecture fits together, and the key engineering trade-offs.",
  },
  {
    id: "data-flow",
    route: "/notes",
    target: '[data-tour="data-flow"]',
    title: "Interactive Data Flow Diagram",
    description:
      "Hover any node to trace connected paths and file references, or click a node to open the full technical breakdown, code snippet, and interview takeaway.",
  },
  {
    id: "interview-qas",
    route: "/notes",
    target: '[data-tour="interview-qas"]',
    title: "Top 10 Interview Q&As & Practice Mode",
    description:
      "Turn on Practice Mode to hide answers, rehearse out loud, and track your mastery across the 10 highest-signal interview questions.",
  },
  {
    id: "export-options",
    route: "/notes",
    target: '[data-tour="export-options"]',
    title: "One-Click Export Options",
    description:
      "Copy your structured cheat sheet directly into Google Docs or download a clean .docx file to review offline before your interview.",
  },
] as const;

export const getTourStepsForRoute = (
  route: DemoTourRoute,
): readonly DemoTourStep[] =>
  DEMO_TOUR_STEPS.filter((step) => step.route === route);
