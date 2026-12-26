import { Suspense } from "react";
import { FileReviewPageView } from "@/features/FileReview/view/FileReviewPageView";

export default function FilesPage() {
  return (
    <Suspense fallback={null}>
      <FileReviewPageView />
    </Suspense>
  );
}
