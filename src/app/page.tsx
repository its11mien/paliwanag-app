import { HeroView } from "@/features/Hero/view/HeroView";
import { HowItWorksView } from "@/features/HowItWorks/view/HowItWorksView";

export default function Home() {
  return (
    <>
      <HeroView />
      <HowItWorksView />
    </>
  );
}
