import { Suspense } from "react";
import { KeySetupPageView } from "@/features/KeySetup/view/KeySetupPageView";

export default function KeyPage() {
  return (
    <Suspense fallback={null}>
      <KeySetupPageView />
    </Suspense>
  );
}
