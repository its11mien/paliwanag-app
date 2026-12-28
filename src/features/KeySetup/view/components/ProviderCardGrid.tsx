import type { IconType } from "react-icons";
import type {
  AIProviderId,
  AIProviderOption,
} from "@/features/KeySetup/model/types/keySetupView.types";
import { cn } from "@/shared/utils/cn.utils";

export interface ProviderCardGridProps {
  providers: readonly AIProviderOption[];
  selectedProvider: AIProviderId;
  groupAriaLabel: string;
  CheckIcon: IconType;
  onSelectProvider: (provider: AIProviderId) => void;
}

export function ProviderCardGrid({
  providers,
  selectedProvider,
  groupAriaLabel,
  CheckIcon,
  onSelectProvider,
}: ProviderCardGridProps) {
  return (
    <div
      role="radiogroup"
      aria-label={groupAriaLabel}
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      {providers.map((provider) => {
        const isSelected = provider.id === selectedProvider;

        return (
          <button
            key={provider.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelectProvider(provider.id)}
            className={cn(
              "flex min-h-[88px] flex-col justify-between rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer",
              isSelected
                ? "border-primary bg-primary/[0.07] dark:border-[#5EE6B0] dark:bg-[#5EE6B0]/10"
                : "border-black/10 bg-white hover:border-primary/45 dark:border-white/10 dark:bg-[#0F2820] dark:hover:border-[#5EE6B0]/45",
            )}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-sm font-semibold text-foreground sm:text-base">
                {provider.name}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-tertiary/40 bg-transparent dark:border-white/25",
                )}
              >
                {isSelected && <CheckIcon className="h-3 w-3" />}
              </span>
            </div>

            <p className="mt-2 font-mono text-xs text-tertiary dark:text-foreground/65">
              {provider.models}
            </p>
          </button>
        );
      })}
    </div>
  );
}
