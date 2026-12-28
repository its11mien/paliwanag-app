import { Suspense } from "react";
import { NotesView } from "@/features/Notes/view/NotesView";

export default function NotesPage() {
  return (
    <Suspense fallback={null}>
      <NotesView />
    </Suspense>
  );
}
