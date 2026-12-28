import type { IconType } from "react-icons";
import type { ComparisonVariant } from "@/features/LandingPage/BeforeAndAfter/model/types/beforeAndAfterView.types";
import { cn } from "@/shared/utils/cn.utils";

export interface BeforeAndAfterCardProps {
  variant: ComparisonVariant;
  title: string;
  points: readonly string[];
  HeaderIcon: IconType;
  PointIcon: IconType;
}

export function BeforeAndAfterCard({
  variant,
  title,
  points,
  HeaderIcon,
  PointIcon,
}: BeforeAndAfterCardProps) {
  const isBefore = variant === "before";

  return (
    <article className="flex flex-col rounded-2xl border border-tertiary/15 bg-white p-6 shadow-xs transition-colors dark:border-tertiary/20 dark:bg-[#0F2820] dark:shadow-none sm:p-8">
      <div className="flex items-center gap-3.5">
        <span
          className={cn(
            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            isBefore
              ? "bg-danger-soft text-danger dark:bg-danger/20 dark:text-[#F28B82]"
              : "bg-success-soft text-success dark:bg-[#5EE6B0]/12 dark:text-[#5EE6B0]",
          )}
        >
          <HeaderIcon aria-hidden="true" className="h-5 w-5" />
        </span>

        <h3 className="text-lg font-bold tracking-tight text-foreground">
          {title}
        </h3>
      </div>

      <ul className="mt-6 space-y-3.5">
        {points.map((point) => (
          <li key={point} className="flex items-start gap-3">
            <PointIcon
              aria-hidden="true"
              className={cn(
                "mt-0.5 h-4 w-4 shrink-0",
                isBefore
                  ? "text-danger dark:text-[#F28B82]"
                  : "text-success dark:text-[#5EE6B0]",
              )}
            />
            <span
              className={cn(
                "text-sm leading-relaxed",
                isBefore
                  ? "text-tertiary dark:text-foreground/65"
                  : "text-foreground",
              )}
            >
              {point}
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}
