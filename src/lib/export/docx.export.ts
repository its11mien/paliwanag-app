import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { EXPORT_ATTRIBUTION_FOOTER } from "@/lib/export/googleDocs.export";
import { createLibError } from "@/lib/types/byok.types";
import type { ConfidenceTag, GeneratedNotes } from "@/lib/types/notes.types";

const formatTagBadge = (tag: ConfidenceTag): string =>
  tag === "found_in_code" ? "[Found in code]" : "[Inferred]";

export const buildDocxFilename = (repoFullName: string): string => {
  const slug = repoFullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `paliwanag-${slug || "interview-notes"}.docx`;
};

export const buildNotesDocxDocument = (notes: GeneratedNotes): Document => {
  const children: Paragraph[] = [
    new Paragraph({
      text: `${notes.repoFullName} — Interview Notes`,
      heading: HeadingLevel.TITLE,
    }),
    new Paragraph({
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: `Source: ${notes.source}  •  Provider: ${notes.provider}  •  Generated: ${notes.generatedAt}`,
          size: 18,
          color: "5C6660",
        }),
      ],
    }),
  ];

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
      new Paragraph({
        spacing: { after: 120 },
        text: qa.answer,
      }),
    );
  });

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
): Promise<Blob> => {
  try {
    const document = buildNotesDocxDocument(notes);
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
): Promise<string> => {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    throw createLibError({
      code: "EXPORT_FAILED",
      message: "File downloads are only supported in a browser environment.",
      retryable: false,
    });
  }

  const blob = await createNotesDocxBlob(notes);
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
