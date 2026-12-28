import { useId } from "react";
import { BEFORE_AND_AFTER_CONSTANTS } from "@/features/LandingPage/BeforeAndAfter/model/constants/beforeAndAfterView.constants";
import { Badge } from "@/shared/components/Badge/Badge";

export function BeforeAndAfterView() {
  const headingId = useId();

  return (
    <section
      id={BEFORE_AND_AFTER_CONSTANTS.SECTION_ID}
      aria-labelledby={headingId}
      className="scroll-mt-20 border-t border-line py-16 md:py-24 lg:flex lg:min-h-svh lg:items-center lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1400px] px-5 md:px-8 xl:px-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium uppercase tracking-wider text-primary">
            {BEFORE_AND_AFTER_CONSTANTS.EYEBROW}
          </p>
          <h2
            id={headingId}
            className="font-serif text-[clamp(32px,3.4vw,52px)] font-normal leading-[1.12] tracking-tight text-foreground"
          >
            {BEFORE_AND_AFTER_CONSTANTS.HEADING}
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-2.5 rounded-lg border border-line bg-surface p-6">
            <Badge tone="success" withDot>
              {BEFORE_AND_AFTER_CONSTANTS.FOUND_LABEL}
            </Badge>
            <p className="text-sm leading-relaxed text-foreground sm:text-base">
              {BEFORE_AND_AFTER_CONSTANTS.FOUND_DESCRIPTION}
            </p>
          </div>

          <div className="space-y-2.5 rounded-lg border border-line bg-surface p-6">
            <Badge tone="warning" withDot>
              {BEFORE_AND_AFTER_CONSTANTS.INFERRED_LABEL}
            </Badge>
            <p className="text-sm leading-relaxed text-foreground sm:text-base">
              {BEFORE_AND_AFTER_CONSTANTS.INFERRED_DESCRIPTION}
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-tertiary">
          {BEFORE_AND_AFTER_CONSTANTS.LIMITATIONS}
        </p>

        <div className="mt-10 overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-background">
                <th className="px-5 py-3.5 font-medium text-tertiary">
                  {BEFORE_AND_AFTER_CONSTANTS.TABLE_COLUMNS.ASPECT}
                </th>
                <th className="px-5 py-3.5 font-medium text-tertiary">
                  {BEFORE_AND_AFTER_CONSTANTS.TABLE_COLUMNS.BEFORE}
                </th>
                <th className="px-5 py-3.5 font-semibold text-foreground">
                  {BEFORE_AND_AFTER_CONSTANTS.TABLE_COLUMNS.AFTER}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {BEFORE_AND_AFTER_CONSTANTS.ROWS.map((row) => (
                <tr key={row.aspect}>
                  <td className="px-5 py-4 font-medium text-foreground">
                    {row.aspect}
                  </td>
                  <td className="px-5 py-4 text-tertiary">{row.chatPaste}</td>
                  <td className="px-5 py-4 text-foreground">{row.paliwanag}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
