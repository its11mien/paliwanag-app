"use client";

import { FiCheck, FiCopy } from "react-icons/fi";
import { Button } from "@/shared/components/Button/Button";
import type { ButtonProps } from "@/shared/components/Button/Button";
import { UI_CONSTANTS } from "@/shared/constants/ui.constants";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import { cn } from "@/shared/utils/cn.utils";
import { COPY_BUTTON_STYLES } from "./copyButton.styles";

export interface CopyButtonProps extends Omit<
  ButtonProps,
  "children" | "onClick" | "leftIcon"
> {
  text: string;
  label?: string;
  copiedLabel?: string;
  resetDelayMs?: number;
  onCopied?: (copiedText: string) => void;
}

export function CopyButton({
  text,
  label = UI_CONSTANTS.COPY_DEFAULT_LABEL,
  copiedLabel = UI_CONSTANTS.COPY_SUCCESS_LABEL,
  resetDelayMs = UI_CONSTANTS.COPY_RESET_DELAY_MS,
  onCopied,
  variant = "outline",
  size = "sm",
  className,
  ...props
}: CopyButtonProps) {
  const { copied, copy } = useCopyToClipboard(resetDelayMs);

  const handleCopy = async () => {
    const succeeded = await copy(text);
    if (succeeded) {
      onCopied?.(text);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleCopy}
      aria-live="polite"
      leftIcon={copied ? <FiCheck /> : <FiCopy />}
      className={cn(copied && COPY_BUTTON_STYLES.COPIED, className)}
      {...props}
    >
      {copied ? copiedLabel : label}
    </Button>
  );
}
