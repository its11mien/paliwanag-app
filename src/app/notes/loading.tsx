import { Spinner } from "@/shared/components/Spinner/Spinner";

export default function NotesLoading() {
  return (
    <div className="mx-auto max-w-[1400px] px-5 py-12 md:px-8 xl:px-10">
      <div className="flex items-center gap-3 text-sm text-tertiary">
        <Spinner size="sm" label="Loading interview notes..." />
        <span>Loading interview notes...</span>
      </div>
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div className="hidden h-72 animate-pulse rounded-lg border border-line bg-surface lg:block" />
        <div className="space-y-5">
          <div className="h-40 animate-pulse rounded-lg border border-line bg-surface" />
          <div className="h-64 animate-pulse rounded-lg border border-line bg-surface" />
        </div>
      </div>
    </div>
  );
}
