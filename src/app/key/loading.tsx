import { Spinner } from "@/shared/components/Spinner/Spinner";

export default function KeyLoading() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-12 md:px-8">
      <div className="flex items-center gap-3 text-sm text-tertiary">
        <Spinner size="sm" label="Loading AI provider setup..." />
        <span>Loading AI provider setup...</span>
      </div>
      <div className="mt-8 space-y-4">
        <div className="h-40 animate-pulse rounded-lg border border-line bg-surface" />
        <div className="h-44 animate-pulse rounded-lg border border-line bg-surface" />
      </div>
    </div>
  );
}
