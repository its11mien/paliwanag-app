import type { IconType } from "react-icons";

export interface HowItWorksStepCardProps {
  number: string;
  title: string;
  description: string;
  StepIcon: IconType;
}

export function HowItWorksStepCard({
  number,
  title,
  description,
  StepIcon,
}: HowItWorksStepCardProps) {
  return (
    <article className="flex flex-col rounded-2xl border border-tertiary/15 bg-white p-6 shadow-xs transition-colors dark:border-tertiary/20 dark:bg-[#0F2820] dark:shadow-none sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-[#5EE6B0]/10 dark:text-[#5EE6B0]">
          <StepIcon aria-hidden="true" className="h-5 w-5" />
        </span>

        <span className="font-mono text-xs text-tertiary dark:text-foreground/50">
          {number}
        </span>
      </div>

      <h3 className="mt-6 text-lg font-bold tracking-tight text-foreground">
        {title}
      </h3>

      <p className="mt-2.5 text-sm leading-relaxed text-tertiary dark:text-foreground/70">
        {description}
      </p>
    </article>
  );
}
