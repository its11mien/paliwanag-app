import { useId } from "react";
import { WHAT_YOU_GET_CONSTANTS } from "@/features/LandingPage/WhatYouGet/model/constants/whatYouGetView.constants";
import { Badge } from "@/shared/components/Badge/Badge";

export function WhatYouGetView() {
  const headingId = useId();
  const { SPECIMEN, CALLOUTS } = WHAT_YOU_GET_CONSTANTS;

  return (
    <section
      id={WHAT_YOU_GET_CONSTANTS.SECTION_ID}
      aria-labelledby={headingId}
      className="scroll-mt-20 border-t border-line py-16 md:py-24 lg:flex lg:min-h-svh lg:items-center lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8 xl:px-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium uppercase tracking-wider text-primary">
            {WHAT_YOU_GET_CONSTANTS.EYEBROW}
          </p>
          <h2
            id={headingId}
            className="font-serif text-[clamp(32px,3.4vw,52px)] font-normal leading-[1.12] tracking-tight text-foreground"
          >
            {WHAT_YOU_GET_CONSTANTS.HEADING}
          </h2>
          <p className="text-base leading-relaxed text-tertiary lg:text-lg">
            {WHAT_YOU_GET_CONSTANTS.SUBTITLE}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="divide-y divide-line rounded-lg border border-line bg-surface lg:col-span-8">
            <div className="space-y-2 p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-tertiary">
                {SPECIMEN.TLDR_LABEL}
              </p>
              <p className="text-base leading-relaxed text-foreground">
                {SPECIMEN.TLDR_TEXT}
              </p>
            </div>

            <div className="space-y-3 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wider text-tertiary">
                  {SPECIMEN.TOPIC_LABEL}
                </p>
                <Badge tone="success" withDot>
                  {SPECIMEN.EVIDENCE_BADGE}
                </Badge>
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                {SPECIMEN.TOPIC_TITLE}
              </h3>
              <p className="text-sm leading-relaxed text-tertiary sm:text-base">
                {SPECIMEN.TOPIC_BODY}
              </p>
              <p className="font-mono text-xs text-primary">
                {SPECIMEN.EVIDENCE_PATH}
              </p>
            </div>

            <div className="space-y-3 p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-tertiary">
                {SPECIMEN.FLOW_LABEL}
              </p>
              <ol className="flex flex-wrap items-center gap-2">
                {SPECIMEN.FLOW_STEPS.map((step, index) => (
                  <li key={step} className="inline-flex items-center gap-2">
                    <span className="rounded-md border border-line bg-background px-3 py-1.5 font-mono text-xs text-foreground">
                      {step}
                    </span>
                    {index < SPECIMEN.FLOW_STEPS.length - 1 && (
                      <span aria-hidden="true" className="text-tertiary">
                        →
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-2 p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-tertiary">
                {SPECIMEN.QA_LABEL}
              </p>
              <p className="text-base font-semibold text-foreground">
                {SPECIMEN.QA_QUESTION}
              </p>
              <p className="border-l-2 border-highlight bg-highlight-soft/35 px-3.5 py-2.5 text-sm leading-relaxed text-foreground">
                {SPECIMEN.QA_ANSWER}
              </p>
            </div>
          </div>

          <aside className="flex flex-col justify-between gap-6 lg:col-span-4">
            <ul className="divide-y divide-line border-t border-b border-line">
              {CALLOUTS.map((callout) => (
                <li key={callout.label} className="space-y-1.5 py-5">
                  <p className="text-sm font-semibold text-foreground">
                    <span className="nb-mark">{callout.label}</span>
                  </p>
                  <p className="text-sm leading-relaxed text-tertiary">
                    {callout.text}
                  </p>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
