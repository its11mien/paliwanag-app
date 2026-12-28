import { useId } from "react";
import { BEFORE_AND_AFTER_CONSTANTS } from "@/features/LandingPage/BeforeAndAfter/model/constants/beforeAndAfterView.constants";
import { BeforeAndAfterCard } from "./components/BeforeAndAfterCard";

export function BeforeAndAfterView() {
  const headingId = useId();

  return (
    <section
      id={BEFORE_AND_AFTER_CONSTANTS.SECTION_ID}
      aria-labelledby={headingId}
      className="scroll-mt-20 border-t border-tertiary/15 bg-[#F7F9F8] dark:border-tertiary/15 dark:bg-background"
    >
      <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-6 lg:px-8 lg:py-28">
        <h2
          id={headingId}
          className="text-2xl font-bold tracking-tight text-foreground md:text-3xl"
        >
          {BEFORE_AND_AFTER_CONSTANTS.HEADING}
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {BEFORE_AND_AFTER_CONSTANTS.CARDS.map((card) => (
            <BeforeAndAfterCard
              key={card.id}
              variant={card.variant}
              title={card.title}
              points={card.points}
              HeaderIcon={
                card.variant === "before"
                  ? BEFORE_AND_AFTER_CONSTANTS.ICONS.BEFORE_HEADER
                  : BEFORE_AND_AFTER_CONSTANTS.ICONS.AFTER_HEADER
              }
              PointIcon={
                card.variant === "before"
                  ? BEFORE_AND_AFTER_CONSTANTS.ICONS.BEFORE_POINT
                  : BEFORE_AND_AFTER_CONSTANTS.ICONS.AFTER_POINT
              }
            />
          ))}
        </div>
      </div>
    </section>
  );
}
