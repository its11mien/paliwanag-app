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
    <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-lg border border-line bg-surface p-6 sm:flex-row sm:items-center md:p-8">
      <div className="space-y-1.5">
        <h3 className="font-serif text-2xl font-normal tracking-tight text-foreground">
          {heading}
        </h3>
        <p className="text-sm leading-relaxed text-tertiary sm:text-base">
          {subtitle}
        </p>
      </div>

      <Button
        variant="primary"
        size="lg"
        rightIcon={<ArrowIcon className="h-4 w-4" />}
        onClick={onScanRepoClick}
        className="shrink-0"
      >
        {buttonLabel}
      </Button>
    </div>
  );
}
