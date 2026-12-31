import { buildFileMap } from "@/lib/github/fileMap.github";
import { createLibError } from "@/lib/types/byok.types";
import type { ConfidenceTag, GeneratedNotes } from "@/lib/types/notes.types";
import type { RepoFile } from "@/lib/types/repo.types";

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

export const buildGoogleDocsHtml = (
  notes: GeneratedNotes,
  repoFiles?: readonly RepoFile[],
): string => {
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

  const tldrHtml = notes.tldr
    ? `<section><h2>TL;DR</h2><p><strong>In one line:</strong> ${escapeHtml(notes.tldr.oneLiner)}</p><p>${escapeHtml(notes.tldr.pitch30s)}</p></section>`
    : "";

  const architectureHtml = notes.architecture
    ? `<section><h2>Architecture at a Glance</h2><ul>${notes.architecture.folderTree
        .map(
          (entry) =>
            `<li><code>${escapeHtml(entry.path)}</code> — ${escapeHtml(entry.purpose)}</li>`,
        )
        .join("")}</ul>${
        notes.architecture.requestLifecycle
          ? `<p><strong>Request lifecycle:</strong> ${escapeHtml(notes.architecture.requestLifecycle)}</p>`
          : ""
      }</section>`
    : "";

  const readFirstHtml =
    notes.readFirst && notes.readFirst.length > 0
      ? `<section><h2>Read These Files First</h2><ol>${notes.readFirst
          .map(
            (entry) =>
              `<li><code>${escapeHtml(entry.path)}</code> (${escapeHtml(entry.readTime)}) — ${escapeHtml(entry.why)}</li>`,
          )
          .join("")}</ol></section>`
      : "";

  const glossaryHtml =
    notes.glossary && notes.glossary.length > 0
      ? `<section><h2>Glossary</h2><ul>${notes.glossary
          .map(
            (entry) =>
              `<li><strong>${escapeHtml(entry.term)}:</strong> ${escapeHtml(entry.definition)}</li>`,
          )
          .join("")}</ul></section>`
      : "";

  const gapsHtml =
    notes.gaps && notes.gaps.length > 0
      ? `<section><h2>Gaps &amp; Caveats</h2><ul>${notes.gaps
          .map((gap) => `<li>${escapeHtml(gap)}</li>`)
          .join("")}</ul></section>`
      : "";

  const fileMap = repoFiles ? buildFileMap(repoFiles) : null;
  const fileMapHtml =
    fileMap && fileMap.edges.length > 0
      ? `<section><h2>File Map (Static Imports${fileMap.hasTableLinks ? " &amp; Shared Tables" : ""})</h2><ul>${fileMap.edges
          .map(
            (edge) =>
              `<li><code>${escapeHtml(edge.source)}</code> &rarr; <code>${escapeHtml(edge.target)}</code>${edge.label ? ` <em>(${escapeHtml(edge.label)})</em>` : ""}${edge.isCycle ? " <strong>[circular]</strong>" : ""}</li>`,
          )
          .join("")}</ul></section>`
      : "";

  return [
    `<article style="font-family: Inter, Arial, sans-serif; line-height: 1.5; color: #171717;">`,
    `<h1>${escapeHtml(notes.repoFullName)} — Interview Notes</h1>`,
    `<p><small>Source: ${escapeHtml(notes.source)} · Provider: ${escapeHtml(notes.provider)} · Generated: ${escapeHtml(notes.generatedAt)}</small></p>`,
    tldrHtml,
    architectureHtml,
    sectionsHtml,
    fileMapHtml,
    readFirstHtml,
    `<section><h2>Top ${notes.qas.length} Interview Q&amp;As</h2><ol>${qasHtml}</ol></section>`,
    glossaryHtml,
    gapsHtml,
    `<hr/>`,
    `<p><em>${escapeHtml(EXPORT_ATTRIBUTION_FOOTER)}</em></p>`,
    `</article>`,
  ].join("");
};

export const buildPlainTextNotes = (
  notes: GeneratedNotes,
  repoFiles?: readonly RepoFile[],
): string => {
  const lines: string[] = [
    `${notes.repoFullName} — Interview Notes`,
    `Source: ${notes.source} | Provider: ${notes.provider} | Generated: ${notes.generatedAt}`,
    "",
  ];

  if (notes.tldr) {
    lines.push("## TL;DR");
    lines.push(`In one line: ${notes.tldr.oneLiner}`);
    lines.push(notes.tldr.pitch30s);
    lines.push("");
  }

  if (notes.architecture) {
    lines.push("## Architecture at a Glance");
    for (const entry of notes.architecture.folderTree) {
      lines.push(`- ${entry.path}: ${entry.purpose}`);
    }
    if (notes.architecture.requestLifecycle) {
      lines.push(`Request lifecycle: ${notes.architecture.requestLifecycle}`);
    }
    lines.push("");
  }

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
    if (qa.shortAnswer30s) {
      lines.push(`   30s: ${qa.shortAnswer30s}`);
    }
    lines.push(`   ${qa.answer}`);
  });

  if (notes.readFirst && notes.readFirst.length > 0) {
    lines.push("", "## Read These Files First");
    for (const entry of notes.readFirst) {
      lines.push(`- ${entry.path} (${entry.readTime}): ${entry.why}`);
    }
  }

  if (notes.glossary && notes.glossary.length > 0) {
    lines.push("", "## Glossary");
    for (const entry of notes.glossary) {
      lines.push(`- ${entry.term}: ${entry.definition}`);
    }
  }

  if (notes.gaps && notes.gaps.length > 0) {
    lines.push("", "## Gaps & Caveats");
    for (const gap of notes.gaps) {
      lines.push(`- ${gap}`);
    }
  }

  const fileMap = repoFiles ? buildFileMap(repoFiles) : null;
  if (fileMap && fileMap.edges.length > 0) {
    lines.push("", "## File Map (Static Imports & Shared Tables)");
    for (const edge of fileMap.edges) {
      const suffix = edge.label ? ` (${edge.label})` : "";
      lines.push(`- ${edge.source} -> ${edge.target}${suffix}`);
    }
  }

  lines.push("", "---", EXPORT_ATTRIBUTION_FOOTER);
  return lines.join("\n");
};

export const copyNotesForGoogleDocs = async (
  notes: GeneratedNotes,
  repoFiles?: readonly RepoFile[],
): Promise<void> => {
  if (typeof navigator === "undefined" || !navigator.clipboard) {
    throw createLibError({
      code: "CLIPBOARD_UNAVAILABLE",
      message: "Clipboard access is unavailable in this browser context.",
      retryable: false,
    });
  }

  const html = buildGoogleDocsHtml(notes, repoFiles);
  const plainText = buildPlainTextNotes(notes, repoFiles);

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
