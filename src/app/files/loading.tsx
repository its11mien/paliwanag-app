import { Spinner } from "@/shared/components/Spinner/Spinner";

export default function FilesLoading() {
  return (
    <div className="mx-auto max-w-[1400px] px-5 py-12 md:px-8 xl:px-10">
      <div className="flex items-center gap-3 text-sm text-tertiary">
        <Spinner size="sm" label="Loading repository files..." />
        <span>Loading repository files...</span>
      </div>
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className="h-64 animate-pulse rounded-lg border border-line bg-surface" />
        <div className="h-48 animate-pulse rounded-lg border border-line bg-surface" />
      </div>
    </div>
  );
}
