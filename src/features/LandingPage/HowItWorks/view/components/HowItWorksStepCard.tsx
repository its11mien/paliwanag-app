export interface HowItWorksStepCardProps {
  number: string;
  title: string;
  description: string;
  uiSnippet: string;
}

export function HowItWorksStepCard({
  number,
  title,
  description,
  uiSnippet,
}: HowItWorksStepCardProps) {
  return (
    <li className="relative flex flex-col gap-3 border-l border-line pl-6 md:border-l-0 md:border-t md:pl-0 md:pt-6">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-surface font-mono text-xs font-semibold text-primary">
          {number}
        </span>
        <h3 className="text-base font-semibold tracking-tight text-foreground">
          {title}
        </h3>
      </div>

      <p className="text-sm leading-relaxed text-tertiary">{description}</p>

      <div className="mt-auto pt-2">
        <span className="inline-block max-w-full truncate rounded-md border border-line bg-surface px-2.5 py-1.5 font-mono text-xs text-foreground/85">
          {uiSnippet}
        </span>
      </div>
    </li>
  );
}
