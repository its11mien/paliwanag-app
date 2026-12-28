import Image from "next/image";
import Link from "next/link";

export interface BrandLogoProps {
  href: string;
  ariaLabel: string;
  logoSrc: string;
  logoSize: number;
  wordmark: string;
}

export function BrandLogo({
  href,
  ariaLabel,
  logoSrc,
  logoSize,
  wordmark,
}: BrandLogoProps) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className="inline-flex items-center gap-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Image
        src={logoSrc}
        alt=""
        width={logoSize}
        height={logoSize}
        aria-hidden="true"
        preload
        className="block shrink-0"
      />
      <span
        aria-hidden="true"
        className="-ml-0.5 -translate-y-[1px] text-[21px] font-bold leading-none tracking-[-0.02em] text-foreground lowercase"
      >
        {wordmark}
      </span>
    </Link>
  );
}
