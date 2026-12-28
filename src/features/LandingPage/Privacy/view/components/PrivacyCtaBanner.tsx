import type { IconType } from "react-icons";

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

      <button
        type="button"
        onClick={onScanRepoClick}
        className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#5EE6B0] px-6 py-2.5 text-sm font-semibold text-[#0B1F18] transition-colors hover:bg-[#4AD9A0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EE6B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1F18] cursor-pointer"
      >
        <span>{buttonLabel}</span>
        <ArrowIcon aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}
