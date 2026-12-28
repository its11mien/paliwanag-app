import { useId } from "react";
import { HOW_IT_WORKS_CONSTANTS } from "@/features/LandingPage/HowItWorks/model/constants/howItWorksView.constants";
import { HowItWorksStepCard } from "./components/HowItWorksStepCard";

export function HowItWorksView() {
  const headingId = useId();

  return (
    <section
      id={HOW_IT_WORKS_CONSTANTS.SECTION_ID}
      aria-labelledby={headingId}
      className="scroll-mt-20 border-t border-line py-16 md:py-24 lg:flex lg:min-h-svh lg:items-center lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8 xl:px-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium uppercase tracking-wider text-primary">
            {HOW_IT_WORKS_CONSTANTS.EYEBROW}
          </p>
          <h2
            id={headingId}
            className="font-serif text-[clamp(32px,3.4vw,52px)] font-normal leading-[1.12] tracking-tight text-foreground"
          >
            {HOW_IT_WORKS_CONSTANTS.HEADING}
          </h2>
        </div>

        <ol className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-4 md:gap-6">
          {HOW_IT_WORKS_CONSTANTS.STEPS.map((step) => (
            <HowItWorksStepCard
              key={step.number}
              number={step.number}
              title={step.title}
              description={step.description}
              uiSnippet={step.uiSnippet}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}
