import type { IconType } from "react-icons";
import { LuKeyRound, LuShieldCheck, LuUserX } from "react-icons/lu";
import type { PrivacyIconKey } from "@/features/LandingPage/Privacy/model/types/privacyView.types";

const PRIVACY_ICONS: Record<PrivacyIconKey, IconType> = {
  no_account: LuUserX,
  browser_key: LuKeyRound,
  preview_files: LuShieldCheck,
};

export interface PrivacyCardProps {
  title: string;
  description: string;
  icon: PrivacyIconKey;
}

export function PrivacyCard({ title, description, icon }: PrivacyCardProps) {
  const Icon = PRIVACY_ICONS[icon];

  return (
    <article className="flex flex-col rounded-2xl border border-tertiary/15 bg-white p-6 shadow-xs transition-colors dark:border-tertiary/20 dark:bg-[#0F2820] dark:shadow-none sm:p-7">
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-[#5EE6B0]/10 dark:text-[#5EE6B0]">
        <Icon aria-hidden="true" className="h-5 w-5" />
      </span>

      <h3 className="mt-6 text-lg font-bold tracking-tight text-foreground">
        {title}
      </h3>

      <p className="mt-2.5 text-sm leading-relaxed text-tertiary dark:text-foreground/70">
        {description}
      </p>
    </article>
  );
}
