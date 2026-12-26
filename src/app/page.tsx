import { BeforeAndAfterView } from "@/features/LandingPage/BeforeAndAfter/view/BeforeAndAfterView";
import { HeroView } from "@/features/LandingPage/Hero/view/HeroView";
import { HowItWorksView } from "@/features/LandingPage/HowItWorks/view/HowItWorksView";
import { PrivacyView } from "@/features/LandingPage/Privacy/view/PrivacyView";

export default function Home() {
  return (
    <>
      <HeroView />
      <HowItWorksView />
      <BeforeAndAfterView />
      <PrivacyView />
    </>
  );
}
