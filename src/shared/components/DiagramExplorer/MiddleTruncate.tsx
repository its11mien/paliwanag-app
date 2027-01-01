"use client";

import { memo, useEffect, useRef, useState } from "react";
import { cn } from "@/shared/utils/cn.utils";

/**
 * Middle-truncates a filename or title while preserving the file extension
 * (e.g. `useFileReviewPage.ts` -> `useFileRevi…Page.ts`).
 */
export const middleTruncateText = (text: string, maxChars: number): string => {
  if (text.length <= maxChars || maxChars < 6) {
    return text;
  }

  const dotIdx = text.lastIndexOf(".");
  const hasExt = dotIdx > 0 && text.length - dotIdx <= 8;
  const ext = hasExt ? text.slice(dotIdx) : "";
  const stem = hasExt ? text.slice(0, dotIdx) : text;

  const available = maxChars - 1 - ext.length; // 1 for ellipsis
  if (available <= 2) {
    return `${text.slice(0, Math.max(2, maxChars - 1))}…`;
  }

  const headLen = Math.ceil(available * 0.65);
  const tailLen = Math.max(0, available - headLen);
  const head = stem.slice(0, headLen);
  const tail = tailLen > 0 ? stem.slice(stem.length - tailLen) : "";
  return `${head}…${tail}${ext}`;
};

/**
 * Formats a repository file path into a left-truncated directory tail
 * (e.g. `src/features/FileReview/view/FileReviewView.tsx` -> `…/FileReview/view`).
 */
export const formatPathTail = (filePath: string): string => {
  const parts = filePath.split("/").filter(Boolean);
  if (parts.length <= 1) {
    return "";
  }
  const dirParts = parts.slice(0, -1);
  if (dirParts.length <= 2) {
    return dirParts.join("/");
  }
  return `…/${dirParts.slice(-2).join("/")}`;
};

/**
 * Whenever a basename repeats across visible file paths (e.g., multiple
 * `page.tsx`), computes the nearest distinguishing parent segment prefix
 * (`files/`, `key/`, `notes/`, and `""` for the shallowest/root one).
 */
export const computeDuplicateBasenamePrefixes = (
  paths: readonly string[],
): Map<string, string> => {
  const byBase = new Map<string, string[]>();
  for (const p of paths) {
    const base = p.split("/").pop() ?? p;
    const list = byBase.get(base) ?? [];
    list.push(p);
    byBase.set(base, list);
  }

  const prefixByPath = new Map<string, string>();
  for (const [, group] of byBase) {
    if (group.length <= 1) continue;

    // Shallowest path (e.g. `src/app/page.tsx`) stays plain if strictly shallower
    const depths = group.map((p) => p.split("/").length);
    const minDepth = Math.min(...depths);
    const shallowestCount = depths.filter((d) => d === minDepth).length;

    for (const p of group) {
      const parts = p.split("/").filter(Boolean);
      if (shallowestCount === 1 && parts.length === minDepth) {
        prefixByPath.set(p, "");
        continue;
      }
      const parent = parts.length >= 2 ? parts[parts.length - 2] : "";
      prefixByPath.set(p, parent ? `${parent}/` : "");
    }
  }

  return prefixByPath;
};

export interface MiddleTruncateProps {
  text: string;
  maxChars?: number;
  className?: string;
}

function MiddleTruncateInner({
  text,
  maxChars = 22,
  className,
}: MiddleTruncateProps) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [measuredLimit, setMeasuredLimit] = useState(maxChars);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return undefined;

    const recalc = () => {
      const width = el.clientWidth;
      if (width <= 0) return;
      // Approximate 7.8px per 14px semibold char; keep conservative so text never clips
      const fitChars = Math.max(10, Math.floor(width / 7.8));
      setMeasuredLimit(Math.min(maxChars + 8, fitChars));
    };

    recalc();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [maxChars]);

  const display = middleTruncateText(text, measuredLimit);

  return (
    <span
      ref={spanRef}
      title={text}
      className={cn(
        "block min-w-0 whitespace-nowrap overflow-hidden break-keep",
        className,
      )}
    >
      {display}
    </span>
  );
}

export const MiddleTruncate = memo(MiddleTruncateInner);
