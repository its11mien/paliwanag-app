import { BeforeAndAfterView } from "@/features/LandingPage/BeforeAndAfter/view/BeforeAndAfterView";
import { FAQ_CONSTANTS } from "@/features/LandingPage/Faq/model/constants/faqView.constants";
import { FaqView } from "@/features/LandingPage/Faq/view/FaqView";
import { HeroView } from "@/features/LandingPage/Hero/view/HeroView";
import { HowItWorksView } from "@/features/LandingPage/HowItWorks/view/HowItWorksView";
import { PrivacyView } from "@/features/LandingPage/Privacy/view/PrivacyView";
import { WhatYouGetView } from "@/features/LandingPage/WhatYouGet/view/WhatYouGetView";
import { ENV_CONSTANTS } from "@/shared/constants/env.constants";

const serializeJsonLd = (payload: unknown): string =>
  JSON.stringify(payload).replace(/</g, "\\u003c");

const SOFTWARE_APP_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Paliwanag",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Web",
  url: ENV_CONSTANTS.SITE_URL,
  description:
    "Static-first, BYOK open-source developer tool that scans high-signal GitHub repository files and generates verified What / How / Why interview notes.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
};

const FAQ_PAGE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_CONSTANTS.ITEMS.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(SOFTWARE_APP_JSON_LD),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(FAQ_PAGE_JSON_LD),
        }}
      />
      <HeroView />
      <WhatYouGetView />
      <HowItWorksView />
      <BeforeAndAfterView />
      <PrivacyView />
      <FaqView />
    </>
  );
}
