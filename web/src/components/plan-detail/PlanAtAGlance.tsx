import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Eyebrow } from "@/components/ui/Eyebrow";
import type { OfferingListItem } from "@/lib/public/plans";
import { formatBDT, formatRoi } from "@/lib/utils";

/**
 * The client's plan summary: key facts, how a project runs, and the
 * indicative-price note, with the investor agreement.
 */
export function PlanAtAGlance({
  offering,
  animalAge,
}: {
  offering: OfferingListItem;
  animalAge: { en: string; bn: string } | null;
}) {
  const t = useTranslations("planDetail.glance");
  const tp = useTranslations("app.planText");
  const bn = useLocale() === "bn";
  const remaining = Math.max(0, offering.unitsOffered - offering.unitsFunded);

  const rows: Array<[string, string]> = [
    [t("assetOwner"), t("assetOwnerValue")],
    [t("amount"), t("perUnit", { amount: formatBDT(offering.unitPrice) })],
    ...(animalAge ? ([[t("age"), bn ? animalAge.bn : animalAge.en]] as Array<[string, string]>) : []),
    [t("duration"), tp("months", { count: offering.durationMonths })],
    [t("units"), String(remaining)],
    [t("management"), t("managementValue")],
    [t("monitoring"), t("monitoringValue")],
    [t("return"), formatRoi(offering.roiMin, offering.roiMax)],
  ];
  const flow = t.raw("flow") as string[];

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Eyebrow>{t("eyebrow")}</Eyebrow>
        <p className="font-serif text-[22px] leading-[1.35] text-ink lg:text-[26px]">{t("tagline")}</p>
      </div>

      <dl className="overflow-hidden rounded-xl border border-border-light bg-white">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-1 gap-1 border-b border-border-light px-6 py-3.5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-6"
          >
            <dt className="text-[13.5px] text-ink-secondary">{label}</dt>
            <dd className="text-[14px] font-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3">
        <h3 className="text-[14px] font-bold uppercase tracking-[0.02em] text-ink">{t("flowTitle")}</h3>
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-[13.5px] text-ink-secondary">
          {flow.map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              <span className="rounded-full bg-brand-tint/60 px-3 py-1 font-semibold text-ink">{step}</span>
              {i < flow.length - 1 && <span aria-hidden className="text-brand">→</span>}
            </li>
          ))}
        </ol>
      </div>

      <p className="rounded-xl border border-[#EBD9A8] bg-[#FBF5E6] px-5 py-4 text-[13px] leading-[1.6] text-[#7A5A12]">
        ** {t("priceNote")}
      </p>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-semibold">
        <a href="/api/agreements/sample/investor" target="_blank" rel="noopener" className="text-brand hover:underline">
          {t("agreement")}
        </a>
        <Link href="/terms" target="_blank" className="text-brand hover:underline">
          {t("terms")}
        </Link>
      </div>
    </section>
  );
}
