import type { IconType } from "react-icons";
import { Button } from "@/shared/components/Button/Button";

export interface NoKeyFallbackCardProps {
  title: string;
  description: string;
  copyPromptLabel: string;
  copiedPromptLabel: string;
  waitlistButtonLabel: string;
  waitlistConfirmedNote: string;
  copiedPrompt: boolean;
  waitlistJoined: boolean;
  CheckIcon: IconType;
  CopyIcon: IconType;
  onCopyPromptPack: () => void;
  onJoinWaitlist: () => void;
}

export function NoKeyFallbackCard({
  title,
  description,
  copyPromptLabel,
  copiedPromptLabel,
  waitlistButtonLabel,
  waitlistConfirmedNote,
  copiedPrompt,
  waitlistJoined,
  CheckIcon,
  CopyIcon,
  onCopyPromptPack,
  onJoinWaitlist,
}: NoKeyFallbackCardProps) {
  return (
    <div className="flex flex-col justify-between gap-5 rounded-2xl border border-black/10 bg-white p-5 transition-colors sm:flex-row sm:items-center sm:p-6 dark:border-white/10 dark:bg-[#0F2820]">
      <div className="space-y-1.5">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        <p className="max-w-md text-sm leading-relaxed text-tertiary dark:text-foreground/70">
          {description}
        </p>
        {waitlistJoined && (
          <p
            role="status"
            className="pt-1 text-xs font-medium text-primary"
          >
            {waitlistConfirmedNote}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-2.5 sm:min-w-[200px]">
        <Button
          variant="outline"
          fullWidth
          aria-live="polite"
          leftIcon={
            copiedPrompt ? (
              <CheckIcon className="h-4 w-4 text-success" />
            ) : (
              <CopyIcon className="h-4 w-4" />
            )
          }
          onClick={onCopyPromptPack}
          className="min-h-[44px] rounded-xl"
        >
          {copiedPrompt ? copiedPromptLabel : copyPromptLabel}
        </Button>

        <Button
          variant="ghost"
          fullWidth
          onClick={onJoinWaitlist}
          className="min-h-[44px] rounded-xl border border-black/10 dark:border-white/10"
        >
          {waitlistButtonLabel}
        </Button>
      </div>
    </div>
  );
}
