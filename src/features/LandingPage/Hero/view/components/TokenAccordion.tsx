"use client";

import { useId } from "react";
import type { IconType } from "react-icons";
import { Button } from "@/shared/components/Button/Button";
import { Input } from "@/shared/components/Input/Input";

export interface TokenAccordionProps {
  title: string;
  inputLabel: string;
  inputPlaceholder: string;
  showTokenLabel: string;
  hideTokenLabel: string;
  clearButtonLabel: string;
  sessionOnlyLabel?: string;
  endSessionLabel?: string;
  helperNote: string;
  token: string;
  isSessionOnly?: boolean;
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
  onToggleSessionOnly?: () => void;
  onEndSession?: () => void;
}

export function TokenAccordion({
  title,
  inputLabel,
  inputPlaceholder,
  showTokenLabel,
  hideTokenLabel,
  clearButtonLabel,
  sessionOnlyLabel,
  endSessionLabel,
  helperNote,
  token,
  isSessionOnly = false,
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
  onToggleSessionOnly,
  onEndSession,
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
            <Input
              id={inputId}
              type={isVisible ? "text" : "password"}
              size="lg"
              isMonospace
              value={token}
              onChange={(event) => onTokenChange(event.target.value)}
              placeholder={inputPlaceholder}
              aria-label={inputLabel}
              aria-describedby={helperId}
              autoComplete="off"
              spellCheck={false}
              containerClassName="flex-1"
              className="text-sm placeholder:text-tertiary dark:placeholder:text-foreground/50"
              rightAddon={
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onToggleVisibility}
                  aria-label={isVisible ? hideTokenLabel : showTokenLabel}
                  aria-pressed={isVisible}
                  className="text-tertiary hover:bg-primary/10 hover:text-primary dark:text-foreground/70"
                >
                  {isVisible ? (
                    <EyeOffIcon aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <EyeIcon aria-hidden="true" className="h-4 w-4" />
                  )}
                </Button>
              }
            />

            <Button
              variant="outline"
              onClick={onClearToken}
              disabled={token.length === 0}
              className="min-h-[44px] shrink-0 rounded-xl px-4"
            >
              {clearButtonLabel}
            </Button>
          </div>

          {(sessionOnlyLabel || endSessionLabel) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              {sessionOnlyLabel && onToggleSessionOnly && (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-tertiary dark:text-foreground/75">
                  <input
                    type="checkbox"
                    checked={isSessionOnly}
                    onChange={onToggleSessionOnly}
                    className="h-4 w-4 rounded border-line accent-primary"
                  />
                  <span>{sessionOnlyLabel}</span>
                </label>
              )}

              {endSessionLabel && onEndSession && (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={onEndSession}
                  className="text-danger hover:bg-danger/10 hover:text-danger"
                >
                  {endSessionLabel}
                </Button>
              )}
            </div>
          )}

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
