import { Fragment } from "react";
import { cn } from "@/shared/utils/cn.utils";

export interface InlineCodeTextProps {
  text: string;
  codeClassName?: string;
}

const INLINE_CODE_PATTERN = /(`[^`\n]+`)/g;

export function InlineCodeText({ text, codeClassName }: InlineCodeTextProps) {
  if (!text.includes("`")) {
    return <>{text}</>;
  }

  const parts = text.split(INLINE_CODE_PATTERN);

  return (
    <>
      {parts.map((part, index) => {
        if (part.length >= 3 && part.startsWith("`") && part.endsWith("`")) {
          const code = part.slice(1, -1);
          return (
            <code
              key={index}
              className={cn(
                "rounded border border-line/70 bg-background px-1.5 py-0.5 font-mono text-[0.875em] text-foreground [overflow-wrap:anywhere]",
                codeClassName,
              )}
            >
              {code}
            </code>
          );
        }

        return <Fragment key={index}>{part}</Fragment>;
      })}
    </>
  );
}
