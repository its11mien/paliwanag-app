import {
  FiAlertTriangle,
  FiCheck,
  FiCheckCircle,
  FiX,
} from "react-icons/fi";
import type { ComparisonCardData } from "@/features/LandingPage/BeforeAndAfter/model/types/beforeAndAfterView.types";

const CARDS: readonly ComparisonCardData[] = [
  {
    id: "before",
    variant: "before",
    title: "Pasting files into a chat",
    points: [
      "Length limits force awkward copy-pasting",
      "Lockfile noise crowds out real architecture",
      "Invented features you cannot defend live",
    ],
  },
  {
    id: "after",
    variant: "after",
    title: "Paliwanag",
    points: [
      "Filtered files capped to fit clean context",
      "Evidence labels distinguish code from inferences",
      "Interview format with What / How / Why and Q&As",
    ],
  },
] as const;

export const BEFORE_AND_AFTER_CONSTANTS = {
  SECTION_ID: "before-after",
  HEADING: "Before and after",
  CARDS,
  ICONS: {
    BEFORE_HEADER: FiAlertTriangle,
    AFTER_HEADER: FiCheckCircle,
    BEFORE_POINT: FiX,
    AFTER_POINT: FiCheck,
  },
} as const;
