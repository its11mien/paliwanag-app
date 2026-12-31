import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { buildFileMap } from "@/lib/github/fileMap.github";
import { EXPORT_ATTRIBUTION_FOOTER } from "@/lib/export/googleDocs.export";
import { createLibError } from "@/lib/types/byok.types";
import type { ConfidenceTag, GeneratedNotes } from "@/lib/types/notes.types";
import type { RepoFile } from "@/lib/types/repo.types";

const formatTagBadge = (tag: ConfidenceTag): string =>
  tag === "found_in_code" ? "[Found in code]" : "[Inferred]";

export const buildDocxFilename = (repoFullName: string): string => {
  const slug = repoFullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `paliwanag-${slug || "interview-notes"}.docx`;
};

export const buildNotesDocxDocument = (
  notes: GeneratedNotes,
  repoFiles?: readonly RepoFile[],
): Document => {
  const metaParts = [
    `Source: ${notes.source}`,
    `Provider: ${notes.provider}${notes.model ? ` (${notes.model})` : ""}`,
    ...(notes.branch ? [`Branch: ${notes.branch}`] : []),
    ...(notes.commitSha ? [`Commit: ${notes.commitSha.slice(0, 7)}`] : []),
    `Generated: ${notes.generatedAt}`,
  ];

  const children: Paragraph[] = [
    new Paragraph({
      text: `${notes.repoFullName} — Interview Notes`,
      heading: HeadingLevel.TITLE,
    }),
    new Paragraph({
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: metaParts.join("  •  "),
          size: 18,
          color: "5C6660",
        }),
      ],
    }),
  ];

  if (notes.tldr) {
    children.push(
      new Paragraph({
        text: "TL;DR — 30-Second Pitch",
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 200, after: 100 },
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: "In one line: ", bold: true }),
          new TextRun({ text: notes.tldr.oneLiner }),
        ],
      }),
      new Paragraph({
        text: notes.tldr.pitch30s,
        spacing: { after: 160 },
      }),
    );
  }

  if (notes.architecture) {
    children.push(
      new Paragraph({
        text: "Architecture at a Glance",
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 200, after: 100 },
      }),
    );
    for (const entry of notes.architecture.folderTree) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60 },
          children: [
            new TextRun({ text: entry.path, font: "JetBrains Mono", bold: true }),
            new TextRun({ text: ` — ${entry.purpose}` }),
          ],
        }),
      );
    }
    if (notes.architecture.requestLifecycle) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 160 },
          children: [
            new TextRun({ text: "Request lifecycle: ", bold: true }),
            new TextRun({ text: notes.architecture.requestLifecycle }),
          ],
        }),
      );
    }
  }

  for (const section of notes.sections) {
    children.push(
      new Paragraph({
        text: section.title,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 },
      }),
    );

    if (section.summary) {
      children.push(
        new Paragraph({
          text: section.summary,
          spacing: { after: 120 },
        }),
      );
    }

    for (const item of section.items) {
      const runs: TextRun[] = [
        new TextRun({ text: item.title, bold: true }),
        new TextRun({
          text: ` ${formatTagBadge(item.tag)}`,
          italics: true,
          color: item.tag === "found_in_code" ? "1E7A46" : "9A5B00",
        }),
      ];

      if (item.fileRef) {
        runs.push(
          new TextRun({
            text: ` (${item.fileRef})`,
            font: "JetBrains Mono",
            size: 18,
            color: "0F6B4F",
          }),
        );
      }

      runs.push(new TextRun({ text: `: ${item.detail}` }));

      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 80 },
          children: runs,
        }),
      );
    }
  }

  children.push(
    new Paragraph({
      text: `Top ${notes.qas.length} Interview Q&As`,
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 280, after: 120 },
    }),
  );

  notes.qas.forEach((qa, index) => {
    const questionRuns: TextRun[] = [
      new TextRun({ text: `Q${index + 1}. ${qa.question}`, bold: true }),
      new TextRun({
        text: ` ${formatTagBadge(qa.tag)}`,
        italics: true,
        color: qa.tag === "found_in_code" ? "1E7A46" : "9A5B00",
      }),
    ];

    if (qa.fileRef) {
      questionRuns.push(
        new TextRun({
          text: ` (${qa.fileRef})`,
          font: "JetBrains Mono",
          size: 18,
          color: "0F6B4F",
        }),
      );
    }

    children.push(
      new Paragraph({
        spacing: { before: 120, after: 40 },
        children: questionRuns,
      }),
      ...(qa.shortAnswer30s
        ? [
            new Paragraph({
              spacing: { after: 60 },
              children: [
                new TextRun({ text: "30-second answer: ", bold: true }),
                new TextRun({ text: qa.shortAnswer30s }),
              ],
            }),
          ]
        : []),
      new Paragraph({
        spacing: { after: qa.followUp ? 60 : 120 },
        text: qa.answer,
      }),
      ...(qa.followUp
        ? [
            new Paragraph({
              spacing: { after: 120 },
              children: [
                new TextRun({ text: "Likely follow-up: ", italics: true, bold: true }),
                new TextRun({ text: qa.followUp, italics: true }),
              ],
            }),
          ]
        : []),
    );
  });

  if (notes.readFirst && notes.readFirst.length > 0) {
    children.push(
      new Paragraph({
        text: "Read These Files First",
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 100 },
      }),
    );
    for (const entry of notes.readFirst) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60 },
          children: [
            new TextRun({ text: entry.path, font: "JetBrains Mono", bold: true }),
            new TextRun({ text: ` (${entry.readTime}) — ${entry.why}` }),
          ],
        }),
      );
    }
  }

  if (notes.glossary && notes.glossary.length > 0) {
    children.push(
      new Paragraph({
        text: "Glossary",
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 100 },
      }),
    );
    for (const entry of notes.glossary) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60 },
          children: [
            new TextRun({ text: `${entry.term}: `, bold: true }),
            new TextRun({ text: entry.definition }),
          ],
        }),
      );
    }
  }

  if (notes.gaps && notes.gaps.length > 0) {
    children.push(
      new Paragraph({
        text: "Gaps & Caveats",
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 100 },
      }),
    );
    for (const gap of notes.gaps) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60 },
          text: gap,
        }),
      );
    }
  }

  const fileMap = repoFiles ? buildFileMap(repoFiles) : null;
  if (fileMap && fileMap.edges.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 120 },
        children: [
          new TextRun({
            text: "File Map (Static Imports & Shared Tables)",
            bold: true,
          }),
        ],
      }),
    );

    for (const edge of fileMap.edges) {
      const suffix = edge.label ? ` (${edge.label})` : "";
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: `${edge.source} -> ${edge.target}${suffix}`,
              size: 20,
            }),
          ],
        }),
      );
    }
  }

  children.push(
    new Paragraph({
      spacing: { before: 320 },
      border: {
        top: {
          style: BorderStyle.SINGLE,
          size: 6,
          color: "CCCCCC",
        },
      },
      children: [
        new TextRun({
          text: EXPORT_ATTRIBUTION_FOOTER,
          italics: true,
          size: 18,
          color: "5C6660",
        }),
      ],
    }),
  );

  return new Document({
    sections: [{ children }],
  });
};

export const createNotesDocxBlob = async (
  notes: GeneratedNotes,
  repoFiles?: readonly RepoFile[],
): Promise<Blob> => {
  try {
    const document = buildNotesDocxDocument(notes, repoFiles);
    return await Packer.toBlob(document);
  } catch {
    throw createLibError({
      code: "EXPORT_FAILED",
      message: "Failed to build the .docx file for download.",
      retryable: true,
    });
  }
};

export const downloadNotesAsDocx = async (
  notes: GeneratedNotes,
  repoFiles?: readonly RepoFile[],
): Promise<string> => {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    throw createLibError({
      code: "EXPORT_FAILED",
      message: "File downloads are only supported in a browser environment.",
      retryable: false,
    });
  }

  const blob = await createNotesDocxBlob(notes, repoFiles);
  const filename = buildDocxFilename(notes.repoFullName);
  const objectUrl = URL.createObjectURL(blob);

  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return filename;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};
