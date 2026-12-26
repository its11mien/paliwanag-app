"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/shared/components/Button/Button";
import { WorkflowStepper } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import type { WorkflowStep } from "@/shared/components/WorkflowStepper/WorkflowStepper";
import { ROUTE_PATHS } from "@/shared/constants/routes.constants";

export default function KeyStepPage() {
  const router = useRouter();

  const handleStepClick = (step: WorkflowStep) => {
    if (step === "repo") {
      router.push(ROUTE_PATHS.HOME);
    } else if (step === "files") {
      router.push(ROUTE_PATHS.FILES);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-[#F7F9F8] dark:bg-background">
      <WorkflowStepper
        currentStep="key"
        repoLabel="Step 3 — AI Key"
        onStepClick={handleStepClick}
      />

      <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-16 md:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          AI Key &amp; Generation
        </h1>
        <p className="text-sm leading-relaxed text-tertiary dark:text-foreground/70">
          Step 3 (BYOK provider selection and note synthesis) will live here
          next.
        </p>
        <Button
          variant="outline"
          onClick={() => router.push(ROUTE_PATHS.FILES)}
          className="min-h-[44px]"
        >
          Back to file review
        </Button>
      </div>
    </div>
  );
}
