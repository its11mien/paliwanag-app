import type { IconType } from "react-icons";
import type { ConfidenceTag } from "@/lib/types/notes.types";
import { cn } from "@/shared/utils/cn.utils";
import { SEMANTIC_MARKER_STYLES } from "./semanticMarker.styles";

export interface SemanticMarkerProps {
  kind: ConfidenceTag;
  label: string;
  Icon: IconType;
  className?: string;
}

export function SemanticMarker({
  kind,
  label,
  Icon,
  className,
}: SemanticMarkerProps) {
  return (
    <span
      className={cn(
        SEMANTIC_MARKER_STYLES.BASE,
        SEMANTIC_MARKER_STYLES.KIND[kind],
        className,
      )}
    >
      <Icon aria-hidden="true" className={SEMANTIC_MARKER_STYLES.ICON[kind]} />
      <span>{label}</span>
    </span>
  );
}
