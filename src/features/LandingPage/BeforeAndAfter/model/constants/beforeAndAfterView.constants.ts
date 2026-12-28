export interface ComparisonRow {
  readonly aspect: string;
  readonly chatPaste: string;
  readonly paliwanag: string;
}

const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    aspect: "Context selection",
    chatPaste: "Manual copy-pasting hits length limits; lockfile noise crowds out architecture.",
    paliwanag: "Static filter strips noise first and caps high-signal files to 48,000 tokens.",
  },
  {
    aspect: "Claim verification",
    chatPaste: "Fluent answers blend real code with invented features you cannot defend live.",
    paliwanag: "Every 'Found in code' label is checked against fetched paths and snippets.",
  },
  {
    aspect: "Interview readiness",
    chatPaste: "Long walls of prose that are hard to rehearse out loud.",
    paliwanag: "Structured What / How / Why notes, 30-second pitches, diagram, and Q&A practice.",
  },
] as const;

export const BEFORE_AND_AFTER_CONSTANTS = {
  SECTION_ID: "before-after",
  EYEBROW: "Evidence you can trust",
  HEADING: "Clear separation between verified code and engineering inferences.",
  FOUND_LABEL: "Found in code",
  FOUND_DESCRIPTION:
    "Verified after generation: the cited file path exists in your scanned tree and the quoted snippet matches its actual content.",
  INFERRED_LABEL: "Inferred — check this",
  INFERRED_DESCRIPTION:
    "A reasonable engineering deduction (like scaling trade-offs or missing production safeguards) that isn't explicitly written in the files. Always verify before your interview.",
  LIMITATIONS:
    "What Paliwanag cannot know: runtime traffic, private architecture docs outside the repo, or why a teammate chose a library over coffee.",
  TABLE_COLUMNS: {
    ASPECT: "Aspect",
    BEFORE: "Pasting files into a chat",
    AFTER: "Paliwanag",
  },
  ROWS: COMPARISON_ROWS,
} as const;
