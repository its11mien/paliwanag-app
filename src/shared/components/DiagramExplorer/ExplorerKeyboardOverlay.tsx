"use client";

import { Button } from "@/shared/components/Button/Button";
import { EXPLORER_COPY, EXPLORER_ICONS } from "./explorer.constants";

export interface ExplorerKeyboardOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ExplorerKeyboardOverlay({
  isOpen,
  onClose,
}: ExplorerKeyboardOverlayProps) {
  if (!isOpen) {
    return null;
  }

  const CloseIcon = EXPLORER_ICONS.CLOSE;

  return (
    <div
      role="dialog"
      aria-label="Keyboard shortcuts"
      className="absolute inset-x-3 top-3 z-40 mx-auto max-w-md rounded-lg border border-line bg-surface p-4 shadow-lg"
    >
      <div className="flex items-center justify-between border-b border-line pb-2.5">
        <h3 className="font-serif text-base font-medium text-text-1">
          Keyboard shortcuts
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close shortcuts"
        >
          <CloseIcon className="h-4 w-4" />
        </Button>
      </div>

      <dl className="mt-3 space-y-2 text-xs">
        {EXPLORER_COPY.KEYBOARD_SHORTCUTS.map((item) => (
          <div
            key={item.keys}
            className="flex items-center justify-between gap-4"
          >
            <dt className="text-text-2">{item.description}</dt>
            <dd className="shrink-0 rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-semibold text-text-1">
              {item.keys}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
