"use client";

import { useId } from "react";
import { PRIVACY_CONSTANTS } from "@/features/LandingPage/Privacy/model/constants/privacyView.constants";
import { usePrivacyCta } from "@/features/LandingPage/Privacy/viewmodel/usePrivacyCta";
import { PrivacyCtaBanner } from "./components/PrivacyCtaBanner";

export function PrivacyView() {
  const headingId = useId();
  const { handleScanRepoClick } = usePrivacyCta();
  const ArrowIcon = PRIVACY_CONSTANTS.ICONS.CTA_ARROW;

  return (
    <section
      id={PRIVACY_CONSTANTS.SECTION_ID}
      aria-labelledby={headingId}
      className="scroll-mt-20 border-t border-line py-16 md:py-24 lg:flex lg:min-h-svh lg:items-center lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8 xl:px-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium uppercase tracking-wider text-primary">
            {PRIVACY_CONSTANTS.EYEBROW}
          </p>
          <h2
            id={headingId}
            className="font-serif text-[clamp(32px,3.4vw,52px)] font-normal leading-[1.12] tracking-tight text-foreground"
          >
            {PRIVACY_CONSTANTS.HEADING}
          </h2>
          <p className="text-base leading-relaxed text-tertiary lg:text-lg">
            {PRIVACY_CONSTANTS.SUBTITLE}
          </p>
        </div>

        <ol
          aria-label={PRIVACY_CONSTANTS.FLOW_ARIA_LABEL}
          className="mt-10 grid grid-cols-1 items-stretch gap-4 md:grid-cols-3"
        >
          {PRIVACY_CONSTANTS.HOPS.map((hop, index) => (
            <li
              key={hop.id}
              className="flex flex-col justify-between gap-3 rounded-lg border border-line bg-surface p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-primary">
                  0{index + 1}
                </span>
                {index < PRIVACY_CONSTANTS.HOPS.length - 1 && (
                  <ArrowIcon
                    aria-hidden="true"
                    className="h-4 w-4 text-tertiary"
                  />
                )}
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-foreground">
                  {hop.label}
                </h3>
                <p className="text-sm leading-relaxed text-tertiary">
                  {hop.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-5 text-sm leading-relaxed text-tertiary">
          {PRIVACY_CONSTANTS.STORAGE_NOTE}
        </p>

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
