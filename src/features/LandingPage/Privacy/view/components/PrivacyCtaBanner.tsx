import type { IconType } from "react-icons";
import { Button } from "@/shared/components/Button/Button";

export interface PrivacyCtaBannerProps {
  heading: string;
  subtitle: string;
  buttonLabel: string;
  ArrowIcon: IconType;
  onScanRepoClick: () => void;
}

export function PrivacyCtaBanner({
  heading,
  subtitle,
  buttonLabel,
  ArrowIcon,
  onScanRepoClick,
}: PrivacyCtaBannerProps) {
  return (
    <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#5EE6B0]/15 bg-gradient-to-r from-[#0B1F18] via-[#0E281F] to-[#133A2B] p-8 shadow-sm sm:flex-row sm:items-center md:mt-12 md:p-10 dark:border-[#5EE6B0]/20 dark:shadow-none">
      <div className="space-y-2">
        <h3 className="text-xl font-bold tracking-tight text-white md:text-2xl">
          {heading}
        </h3>
        <p className="text-sm leading-relaxed text-white/75 sm:text-base">
          {subtitle}
        </p>
      </div>

      <Button
        variant="accent"
        rightIcon={<ArrowIcon className="h-4 w-4" />}
        onClick={onScanRepoClick}
        className="min-h-[44px] shrink-0 rounded-xl px-6 py-2.5 font-semibold focus-visible:ring-[#5EE6B0] focus-visible:ring-offset-[#0B1F18]"
      >
        {buttonLabel}
      </Button>
    </div>
  );
}
