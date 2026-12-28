"use client";

import { useId, useState } from "react";
import { FAQ_CONSTANTS } from "@/features/LandingPage/Faq/model/constants/faqView.constants";

export function FaqView() {
  const headingId = useId();
  const [openId, setOpenId] = useState<string | null>(
    FAQ_CONSTANTS.ITEMS[0]?.id ?? null,
  );

  const ChevronUpIcon = FAQ_CONSTANTS.ICONS.CHEVRON_UP;
  const ChevronDownIcon = FAQ_CONSTANTS.ICONS.CHEVRON_DOWN;

  return (
    <section
      id={FAQ_CONSTANTS.SECTION_ID}
      aria-labelledby={headingId}
      className="scroll-mt-20 border-t border-line py-16 md:py-24 lg:flex lg:min-h-svh lg:items-center lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8 xl:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <p className="text-xs font-medium uppercase tracking-wider text-primary">
              {FAQ_CONSTANTS.EYEBROW}
            </p>
            <h2
              id={headingId}
              className="font-serif text-[clamp(32px,3.4vw,52px)] font-normal leading-[1.12] tracking-tight text-foreground"
            >
              {FAQ_CONSTANTS.HEADING}
            </h2>
          </div>

          <div className="divide-y divide-line border-t border-b border-line lg:col-span-8">
            {FAQ_CONSTANTS.ITEMS.map((item) => {
              const isOpen = openId === item.id;
              const panelId = `${headingId}-${item.id}`;

              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() =>
                      setOpenId((current) =>
                        current === item.id ? null : item.id,
                      )
                    }
                    className="flex min-h-[52px] w-full items-center justify-between gap-4 py-4 text-left text-base font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                  >
                    <span>{item.question}</span>
                    {isOpen ? (
                      <ChevronUpIcon
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-tertiary"
                      />
                    ) : (
                      <ChevronDownIcon
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-tertiary"
                      />
                    )}
                  </button>

                  {isOpen && (
                    <p
                      id={panelId}
                      className="pb-5 pr-8 text-sm leading-relaxed text-tertiary sm:text-base"
                    >
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
