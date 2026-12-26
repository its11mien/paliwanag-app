import type { HTMLAttributes, ReactNode } from "react";
import {
  FiAlertCircle,
  FiAlertTriangle,
  FiCheckCircle,
  FiInfo,
  FiX,
} from "react-icons/fi";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import type { StatusTone } from "@/shared/types/ui.types";
import { cn } from "@/shared/utils/cn.utils";
import { ALERT_STYLES } from "./alert.styles";

const TONE_ICONS: Record<StatusTone, ReactNode> = {
  info: <FiInfo aria-hidden="true" />,
  success: <FiCheckCircle aria-hidden="true" />,
  warning: <FiAlertTriangle aria-hidden="true" />,
  danger: <FiAlertCircle aria-hidden="true" />,
};

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: StatusTone;
  title?: string;
  icon?: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}

export function Alert({
  tone = "info",
  title,
  icon,
  onDismiss,
  dismissLabel = UI_CONSTANTS.ALERT_DISMISS_LABEL,
  className,
  children,
  ...props
}: AlertProps) {
  const role = tone === "danger" || tone === "warning" ? "alert" : "status";

  return (
    <div
      role={role}
      className={cn(ALERT_STYLES.BASE, ALERT_STYLES.TONES[tone], className)}
      {...props}
    >
      <span aria-hidden="true" className={ALERT_STYLES.ICON}>
        {icon ?? TONE_ICONS[tone]}
      </span>

      <div className={ALERT_STYLES.BODY}>
        {title && <p className={ALERT_STYLES.TITLE}>{title}</p>}
        {children && <div className={ALERT_STYLES.CONTENT}>{children}</div>}
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className={ALERT_STYLES.DISMISS}
        >
          <FiX aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
