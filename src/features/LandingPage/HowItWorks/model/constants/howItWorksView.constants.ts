import type { IconType } from "react-icons";
import { LuFolderSearch, LuGraduationCap, LuSparkle } from "react-icons/lu";
import type {
  HowItWorksIconKey,
  HowItWorksStep,
} from "@/features/LandingPage/HowItWorks/model/types/howItWorksView.types";

const STEP_ICONS: Record<HowItWorksIconKey, IconType> = {
  scan: LuFolderSearch,
  generate: LuSparkle,
  practice: LuGraduationCap,
};

const STEPS: readonly HowItWorksStep[] = [
  {
    number: "01",
    title: "Scan",
    description:
      "Noise is filtered out first — lockfiles, node_modules, images, and build artifacts stay out of your prompt.",
    icon: "scan",
  },
  {
    number: "02",
    title: "Generate",
    description:
      "Use your own AI key directly from your browser to turn selected source files into structured talking points.",
    icon: "generate",
  },
  {
    number: "03",
    title: "Practice",
    description:
      "Hide answers and test yourself on the top 10 questions before exporting to Google Docs or Word.",
    icon: "practice",
  },
] as const;

export const HOW_IT_WORKS_CONSTANTS = {
  SECTION_ID: "how-it-works",
  HEADING: "How it works",
  STEPS,
  STEP_ICONS,
} as const;
