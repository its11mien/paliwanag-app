import { createLibError } from "@/lib/types/byok.types";
import type { ConfidenceTag, GeneratedNotes } from "@/lib/types/notes.types";

export const EXPORT_ATTRIBUTION_FOOTER =
  "Generated with Paliwanag — Turn any GitHub repo into an interview cheat sheet.";

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatConfidenceLabel = (tag: ConfidenceTag): string =>
  tag === "found_in_code" ? "Found in code" : "Inferred";

export const buildGoogleDocsHtml = (notes: GeneratedNotes): string => {
  const sectionsHtml = notes.sections
    .map((section) => {
      const itemsHtml = section.items
        .map((item) => {
          const refHtml = item.fileRef
            ? ` <code>${escapeHtml(item.fileRef)}</code>`
            : "";
          return `<li><strong>${escapeHtml(item.title)}</strong> <em>[${formatConfidenceLabel(item.tag)}]</em>${refHtml}: ${escapeHtml(item.detail)}</li>`;
        })
        .join("");

      const summaryHtml = section.summary
        ? `<p>${escapeHtml(section.summary)}</p>`
        : "";

      return `<section><h2>${escapeHtml(section.title)}</h2>${summaryHtml}<ul>${itemsHtml}</ul></section>`;
    })
    .join("");

  const qasHtml = notes.qas
    .map((qa, index) => {
      const refHtml = qa.fileRef
        ? ` <code>${escapeHtml(qa.fileRef)}</code>`
        : "";
      return `<li><p><strong>Q${index + 1}: ${escapeHtml(qa.question)}</strong> <em>[${formatConfidenceLabel(qa.tag)}]</em>${refHtml}</p><p>${escapeHtml(qa.answer)}</p></li>`;
    })
    .join("");

  return [
    `<article style="font-family: Inter, Arial, sans-serif; line-height: 1.5; color: #171717;">`,
    `<h1>${escapeHtml(notes.repoFullName)} — Interview Notes</h1>`,
    `<p><small>Source: ${escapeHtml(notes.source)} · Provider: ${escapeHtml(notes.provider)} · Generated: ${escapeHtml(notes.generatedAt)}</small></p>`,
    sectionsHtml,
    `<section><h2>Top ${notes.qas.length} Interview Q&amp;As</h2><ol>${qasHtml}</ol></section>`,
    `<hr/>`,
    `<p><em>${escapeHtml(EXPORT_ATTRIBUTION_FOOTER)}</em></p>`,
    `</article>`,
  ].join("");
};

export const buildPlainTextNotes = (notes: GeneratedNotes): string => {
  const lines: string[] = [
    `${notes.repoFullName} — Interview Notes`,
    `Source: ${notes.source} | Provider: ${notes.provider} | Generated: ${notes.generatedAt}`,
    "",
  ];

  for (const section of notes.sections) {
    lines.push(`## ${section.title}`);
    if (section.summary) {
      lines.push(section.summary);
    }
    for (const item of section.items) {
      const ref = item.fileRef ? ` (${item.fileRef})` : "";
      lines.push(
        `- ${item.title} [${formatConfidenceLabel(item.tag)}]${ref}: ${item.detail}`,
      );
    }
    lines.push("");
  }

  lines.push(`## Top ${notes.qas.length} Interview Q&As`);
  notes.qas.forEach((qa, index) => {
    const ref = qa.fileRef ? ` (${qa.fileRef})` : "";
    lines.push(
      `${index + 1}. ${qa.question} [${formatConfidenceLabel(qa.tag)}]${ref}`,
    );
    lines.push(`   ${qa.answer}`);
  });

  lines.push("", "---", EXPORT_ATTRIBUTION_FOOTER);
  return lines.join("\n");
};

export const copyNotesForGoogleDocs = async (
  notes: GeneratedNotes,
): Promise<void> => {
  if (typeof navigator === "undefined" || !navigator.clipboard) {
    throw createLibError({
      code: "CLIPBOARD_UNAVAILABLE",
      message: "Clipboard access is unavailable in this browser context.",
      retryable: false,
    });
  }

  const html = buildGoogleDocsHtml(notes);
  const plainText = buildPlainTextNotes(notes);

  try {
    if (
      typeof ClipboardItem !== "undefined" &&
      typeof navigator.clipboard.write === "function"
    ) {
      const item = new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plainText], { type: "text/plain" }),
      });
      await navigator.clipboard.write([item]);
      return;
    }

    if (typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(plainText);
      return;
    }
  } catch {
    throw createLibError({
      code: "EXPORT_FAILED",
      message: "Failed to copy formatted notes to the clipboard.",
      retryable: true,
    });
  }

  throw createLibError({
    code: "CLIPBOARD_UNAVAILABLE",
    message: "Clipboard API does not support writing notes.",
    retryable: false,
  });
};
