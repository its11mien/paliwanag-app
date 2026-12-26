import Image from "next/image";
import Link from "next/link";
import { FOOTER_CONSTANTS } from "@/features/Footer/model/constants/footerView.constants";

export function FooterView() {
  return (
    <div className="w-full bg-[#F7F9F8] dark:bg-background">
      <footer className="w-full rounded-t-[2.5rem] border-t border-black/10 bg-white transition-colors md:rounded-t-[3rem] dark:border-white/10 dark:bg-[#0F2820]">
        <div className="mx-auto max-w-[1400px] px-4 pt-12 pb-10 md:px-6 lg:px-8">
          <nav aria-label={FOOTER_CONSTANTS.NAV_ARIA_LABEL}>
            <ul className="flex flex-col items-start gap-2">
              {FOOTER_CONSTANTS.NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="inline-block rounded-sm py-0.5 text-sm text-secondary/80 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:text-foreground/75 dark:hover:text-foreground dark:focus-visible:ring-offset-[#0F2820]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-8 flex flex-col justify-between gap-2 border-b border-black/10 pb-4 text-sm text-tertiary sm:flex-row sm:items-center dark:border-white/10 dark:text-foreground/60">
            <p>{FOOTER_CONSTANTS.COPYRIGHT}</p>
            <p>{FOOTER_CONSTANTS.DEVELOPED_BY}</p>
          </div>

          <div className="flex items-center justify-center pt-8 md:pt-10">
            <Link
              href={FOOTER_CONSTANTS.BRAND.HREF}
              aria-label={FOOTER_CONSTANTS.BRAND.ARIA_LABEL}
              className="inline-flex items-center justify-center gap-0.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0F2820]"
            >
              <Image
                src={FOOTER_CONSTANTS.BRAND.LOGO_SRC}
                alt=""
                width={FOOTER_CONSTANTS.BRAND.LOGO_BASE_SIZE}
                height={FOOTER_CONSTANTS.BRAND.LOGO_BASE_SIZE}
                aria-hidden="true"
                className="block h-14 w-auto shrink-0 md:h-20 lg:h-24"
              />
              <span
                aria-hidden="true"
                className="-ml-2 -mt-1 text-5xl font-bold leading-none tracking-tight text-foreground lowercase md:-ml-3 md:-mt-1.5 md:text-7xl lg:-ml-4 lg:-mt-2 lg:text-8xl"
              >
                {FOOTER_CONSTANTS.BRAND.WORDMARK}
              </span>
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
