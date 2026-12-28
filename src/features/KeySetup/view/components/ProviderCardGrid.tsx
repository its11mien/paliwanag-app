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
      className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface"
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
              "flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary cursor-pointer",
              isSelected
                ? "bg-primary/[0.06]"
                : "hover:bg-background/70",
            )}
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={cn(
                  "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-tertiary/50 bg-transparent",
                )}
              >
                {isSelected && <CheckIcon className="h-3 w-3" />}
              </span>
              <span className="text-sm font-semibold text-foreground sm:text-base">
                {provider.name}
              </span>
            </div>

            <span className="font-mono text-xs text-tertiary">
              {provider.models}
            </span>
          </button>
        );
      })}
    </div>
  );
}
