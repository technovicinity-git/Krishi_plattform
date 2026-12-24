import { useTranslations } from "next-intl";
import { Heading } from "@/components/ui/Heading";
import { Eyebrow } from "@/components/ui/Eyebrow";

/** In the client's order: farmer, investor, supervisor, Hadiana. */
const ROWS = [
  { key: "farmer", tile: "bg-green-deep text-white" },
  { key: "investor", tile: "bg-brand text-white" },
  { key: "steward", tile: "bg-[#E8892B] text-white" },
  { key: "platform", tile: "bg-ink text-white" },
] as const;

export function ProfitSharingSection() {
  const t = useTranslations("planDetail.profitSharing");

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Eyebrow>{t("eyebrow")}</Eyebrow>
        <Heading as="h2" size="subsection" className="lg:text-[36px]">
          {t("heading")}
        </Heading>
        <p className="text-[15px] leading-[1.6] text-ink-secondary">
          {t("paragraph")}
        </p>
      </div>

      <div className="flex flex-col gap-6 rounded-xl border border-border-light bg-white p-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ROWS.map((row) => (
            <div key={row.key} className={`flex flex-col gap-2 rounded-xl px-4 py-5 ${row.tile}`}>
              <span className="text-[30px] font-bold leading-none">{t(`rows.${row.key}.value`)}</span>
              <span className="text-[13px] font-semibold leading-[1.35] opacity-90">
                {t(`rows.${row.key}.label`)}
              </span>
            </div>
          ))}
        </div>

        <p className="pt-2 text-[12px] italic leading-[1.5] text-ink-secondary">
          {t("footnote")}
        </p>
      </div>
    </section>
  );
}