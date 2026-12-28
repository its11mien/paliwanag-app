import { useId } from "react";
import { HOW_IT_WORKS_CONSTANTS } from "@/features/LandingPage/HowItWorks/model/constants/howItWorksView.constants";
import { HowItWorksStepCard } from "./components/HowItWorksStepCard";

export function HowItWorksView() {
  const headingId = useId();

  return (
    <section
      id={HOW_IT_WORKS_CONSTANTS.SECTION_ID}
      aria-labelledby={headingId}
      className="scroll-mt-20 bg-[#F7F9F8] dark:bg-background"
    >
      <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-6 lg:px-8 lg:py-28">
        <h2
          id={headingId}
          className="text-2xl font-bold tracking-tight text-foreground md:text-3xl"
        >
          {HOW_IT_WORKS_CONSTANTS.HEADING}
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_CONSTANTS.STEPS.map((step) => (
            <HowItWorksStepCard
              key={step.number}
              number={step.number}
              title={step.title}
              description={step.description}
              StepIcon={HOW_IT_WORKS_CONSTANTS.STEP_ICONS[step.icon]}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
