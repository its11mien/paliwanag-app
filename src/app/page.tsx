import { BeforeAndAfterView } from "@/features/BeforeAndAfter/view/BeforeAndAfterView";
import { HeroView } from "@/features/Hero/view/HeroView";
import { HowItWorksView } from "@/features/HowItWorks/view/HowItWorksView";
import { PrivacyView } from "@/features/Privacy/view/PrivacyView";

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
