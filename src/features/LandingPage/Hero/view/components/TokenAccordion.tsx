"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import { Button } from "@/shared/components/Button/Button";

export interface TokenAccordionProps {
  title: string;
  inputLabel: string;
  inputPlaceholder: string;
  showTokenLabel: string;
  hideTokenLabel: string;
  clearButtonLabel: string;
  helperNote: string;
  token: string;
  isOpen: boolean;
  isVisible: boolean;
  LockIcon: IconType;
  ChevronUpIcon: IconType;
  ChevronDownIcon: IconType;
  EyeIcon: IconType;
  EyeOffIcon: IconType;
  onToggleOpen: () => void;
  onToggleVisibility: () => void;
  onTokenChange: (nextToken: string) => void;
  onClearToken: () => void;
}

export function TokenAccordion({
  title,
  inputLabel,
  inputPlaceholder,
  showTokenLabel,
  hideTokenLabel,
  clearButtonLabel,
  helperNote,
  token,
  isOpen,
  isVisible,
  LockIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  EyeIcon,
  EyeOffIcon,
  onToggleOpen,
  onToggleVisibility,
  onTokenChange,
  onClearToken,
}: TokenAccordionProps) {
  const panelId = useId();
  const inputId = useId();
  const helperId = useId();

  return (
    <div className="rounded-2xl border border-tertiary/25 bg-background/70 transition-colors dark:border-tertiary/35 dark:bg-secondary/45">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={onToggleOpen}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer"
      >
        <span className="inline-flex items-center gap-2.5">
          <LockIcon aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
          <span>{title}</span>
        </span>
        {isOpen ? (
          <ChevronUpIcon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-tertiary dark:text-foreground/70"
          />
        ) : (
          <ChevronDownIcon
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-tertiary dark:text-foreground/70"
          />
        )}
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="flex flex-col gap-3 border-t border-tertiary/15 px-4 pb-4 pt-3.5 dark:border-tertiary/25"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex min-h-[44px] flex-1 items-center rounded-xl border border-tertiary/30 bg-background pl-3.5 pr-1 text-foreground transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/35 dark:border-tertiary/40 dark:bg-secondary/70">
              <input
                id={inputId}
                type={isVisible ? "text" : "password"}
                value={token}
                onChange={(event) => onTokenChange(event.target.value)}
                placeholder={inputPlaceholder}
                aria-label={inputLabel}
                aria-describedby={helperId}
                autoComplete="off"
                spellCheck={false}
                className="min-h-[44px] w-full min-w-0 bg-transparent font-mono text-sm text-foreground placeholder:text-tertiary focus:outline-none dark:placeholder:text-foreground/50"
              />
              <button
                type="button"
                onClick={onToggleVisibility}
                aria-label={isVisible ? hideTokenLabel : showTokenLabel}
                aria-pressed={isVisible}
                className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-tertiary transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer dark:text-foreground/70"
              >
                {isVisible ? (
                  <EyeOffIcon aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <EyeIcon aria-hidden="true" className="h-4 w-4" />
                )}
              </button>
            </div>

            <Button
              variant="outline"
              onClick={onClearToken}
              disabled={token.length === 0}
              className="min-h-[44px] shrink-0 rounded-xl px-4"
            >
              {clearButtonLabel}
            </Button>
          </div>

          <p
            id={helperId}
            className="text-xs leading-relaxed text-tertiary dark:text-foreground/65"
          >
            {helperNote}
          </p>
        </div>
      )}
    </div>
  );
}
