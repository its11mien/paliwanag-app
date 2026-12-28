import { Spinner } from "@/shared/components/Spinner/Spinner";

export default function KeyLoading() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full flex-col items-center justify-center gap-3 bg-[#F7F9F8] px-4 text-center dark:bg-background">
      <Spinner size="lg" label="Loading AI provider setup..." />
      <p className="text-sm font-medium text-tertiary dark:text-foreground/75">
        Loading AI provider setup...
      </p>
    </div>
  );
}
