"use client";

import { useId } from "react";
import { PRIVACY_CONSTANTS } from "@/features/LandingPage/Privacy/model/constants/privacyView.constants";
import { usePrivacyCta } from "@/features/LandingPage/Privacy/viewmodel/usePrivacyCta";
import { PrivacyCard } from "./components/PrivacyCard";
import { PrivacyCtaBanner } from "./components/PrivacyCtaBanner";

export function PrivacyView() {
  const headingId = useId();
  const { handleScanRepoClick } = usePrivacyCta();

  return (
    <section
      id={PRIVACY_CONSTANTS.SECTION_ID}
      aria-labelledby={headingId}
      className="scroll-mt-20 border-t border-tertiary/15 bg-[#F7F9F8] dark:border-tertiary/15 dark:bg-background"
    >
      <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-6 lg:px-8 lg:py-28">
        <h2
          id={headingId}
          className="text-2xl font-bold tracking-tight text-foreground md:text-3xl"
        >
          {PRIVACY_CONSTANTS.HEADING}
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {PRIVACY_CONSTANTS.CARDS.map((card) => (
            <PrivacyCard
              key={card.id}
              title={card.title}
              description={card.description}
              CardIcon={PRIVACY_CONSTANTS.CARD_ICONS[card.icon]}
            />
          ))}
        </div>

        <PrivacyCtaBanner
          heading={PRIVACY_CONSTANTS.CTA.HEADING}
          subtitle={PRIVACY_CONSTANTS.CTA.SUBTITLE}
          buttonLabel={PRIVACY_CONSTANTS.CTA.BUTTON_LABEL}
          ArrowIcon={PRIVACY_CONSTANTS.ICONS.CTA_ARROW}
          onScanRepoClick={handleScanRepoClick}
        />
      </div>
    </section>
  );
}
