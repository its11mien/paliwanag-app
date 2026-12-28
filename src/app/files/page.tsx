import { Suspense } from "react";
import { FileReviewView } from "@/features/FileReview/view/FileReviewView";

export default function FilesPage() {
  return (
    <Suspense fallback={null}>
      <FileReviewView />
    </Suspense>
  );
}
