"use client";

import { useKeySetupPage } from "@/features/KeySetup/viewmodel/useKeySetupPage";
import { KeySetupView } from "./KeySetupView";

export function KeySetupPageView() {
  const { repo, handleGenerate, handleStepClick } = useKeySetupPage();

  return (
    <KeySetupView
      repo={repo}
      onGenerate={handleGenerate}
      onStepClick={handleStepClick}
    />
  );
}
