import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { cn } from "@/shared/utils/cn.utils";
import { SEMANTIC_CALLOUT_STYLES } from "./semanticCallout.styles";
import type { SemanticCalloutTone } from "./semanticCallout.styles";

export type { SemanticCalloutTone };

export interface SemanticCalloutProps {
  tone: SemanticCalloutTone;
  label: string;
  Icon: IconType;
  tinted?: boolean;
  children: ReactNode;
  className?: string;
}

export function SemanticCallout({
  tone,
  label,
  Icon,
  tinted = true,
  children,
  className,
}: SemanticCalloutProps) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        SEMANTIC_CALLOUT_STYLES.BASE,
        SEMANTIC_CALLOUT_STYLES.RULE[tone],
        tinted
          ? SEMANTIC_CALLOUT_STYLES.TINTED[tone]
          : SEMANTIC_CALLOUT_STYLES.UNTINTED,
        className,
      )}
    >
      <div
        className={cn(
          SEMANTIC_CALLOUT_STYLES.HEADER,
          SEMANTIC_CALLOUT_STYLES.LABEL[tone],
        )}
      >
        <Icon
          aria-hidden="true"
          className={SEMANTIC_CALLOUT_STYLES.ICON[tone]}
        />
        <span>{label}</span>
      </div>
      <div className={SEMANTIC_CALLOUT_STYLES.BODY}>{children}</div>
    </div>
  );
}
