import { Suspense } from "react";
import { KeySetupView } from "@/features/KeySetup/view/KeySetupView";

export default function KeyPage() {
  return (
    <Suspense fallback={null}>
      <KeySetupView />
    </Suspense>
  );
}
