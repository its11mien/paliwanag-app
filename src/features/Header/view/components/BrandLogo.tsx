import Image from "next/image";
import Link from "next/link";
import { HEADER_VIEW_STYLES } from "../headerView.styles";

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
      className={HEADER_VIEW_STYLES.BRAND_LINK}
    >
      <Image
        src={logoSrc}
        alt=""
        width={logoSize}
        height={logoSize}
        aria-hidden="true"
        preload
        className={HEADER_VIEW_STYLES.LOGO_IMAGE}
      />
      <span aria-hidden="true" className={HEADER_VIEW_STYLES.WORDMARK}>
        {wordmark}
      </span>
    </Link>
  );
}
