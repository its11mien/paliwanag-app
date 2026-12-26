import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import type { ComponentSize } from "@/shared/types/ui.types";
import { cn } from "@/shared/utils/cn.utils";
import { SPINNER_STYLES } from "./spinner.styles";

export interface SpinnerProps {
  size?: ComponentSize;
  tone?: keyof typeof SPINNER_STYLES.TONES;
  label?: string;
  className?: string;
}

export function Spinner({
  size = "md",
  tone = "primary",
  label = UI_CONSTANTS.SPINNER_DEFAULT_LABEL,
  className,
}: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cn(
        SPINNER_STYLES.WRAPPER,
        SPINNER_STYLES.TONES[tone],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(SPINNER_STYLES.ICON, SPINNER_STYLES.SIZES[size])}
      />
      <span className={SPINNER_STYLES.SR_ONLY}>{label}</span>
    </span>
  );
}
