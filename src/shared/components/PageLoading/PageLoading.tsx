import { Spinner } from "@/shared/components/Spinner/Spinner";
import { cn } from "@/shared/utils/cn.utils";
import { PAGE_LOADING_STYLES } from "./PageLoading.styles";

export type PageLoadingVariant = "files" | "key" | "notes";

export interface PageLoadingProps {
  readonly label: string;
  readonly variant: PageLoadingVariant;
}

export function PageLoading({ label, variant }: PageLoadingProps) {
  return (
    <div className={PAGE_LOADING_STYLES.CONTAINER[variant]}>
      <div className={PAGE_LOADING_STYLES.HEADER}>
        <Spinner size="sm" label={label} />
        <span>{label}</span>
      </div>

      {variant === "files" && (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
          <div className={cn("h-64", PAGE_LOADING_STYLES.SKELETON_BLOCK)} />
          <div className={cn("h-48", PAGE_LOADING_STYLES.SKELETON_BLOCK)} />
        </div>
      )}

      {variant === "key" && (
        <div className="mt-8 space-y-4">
          <div className={cn("h-40", PAGE_LOADING_STYLES.SKELETON_BLOCK)} />
          <div className={cn("h-44", PAGE_LOADING_STYLES.SKELETON_BLOCK)} />
        </div>
      )}

      {variant === "notes" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <div
            className={cn(
              "hidden h-72 lg:block",
              PAGE_LOADING_STYLES.SKELETON_BLOCK,
            )}
          />
          <div className="space-y-5">
            <div className={cn("h-40", PAGE_LOADING_STYLES.SKELETON_BLOCK)} />
            <div className={cn("h-64", PAGE_LOADING_STYLES.SKELETON_BLOCK)} />
          </div>
        </div>
      )}
    </div>
  );
}
