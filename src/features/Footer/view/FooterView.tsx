import { FOOTER_CONSTANTS } from "@/features/Footer/model/constants/footerView.constants";
import { BrandWordmark } from "@/shared/components/BrandWordmark/BrandWordmark";

export function FooterView() {
  return (
    <footer className="w-full border-t border-line bg-surface transition-colors">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 py-10 md:px-8 xl:px-10">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <BrandWordmark size="footer" />

          <nav aria-label={FOOTER_CONSTANTS.NAV_ARIA_LABEL}>
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {FOOTER_CONSTANTS.NAV_ITEMS.map((item) => {
                const isExternal = item.href.startsWith("http");
                return (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noopener noreferrer" : undefined}
                      className="inline-flex min-h-[44px] items-center text-sm text-tertiary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-line pt-6 text-xs text-tertiary sm:flex-row sm:items-center">
          <p>{FOOTER_CONSTANTS.COPYRIGHT}</p>
          <p>{FOOTER_CONSTANTS.DEVELOPED_BY}</p>
        </div>
      </div>
    </footer>
  );
}
