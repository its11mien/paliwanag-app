import { Suspense } from "react";
import { NotesPageView } from "@/features/Notes/view/NotesPageView";

export default function NotesPage() {
  return (
    <Suspense fallback={null}>
      <NotesPageView />
    </Suspense>
  );
}
