import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ExternalLinkIcon } from "@/components/icons";

/** Terms, Privacy Policy and the blank Investor Agreement (the "Contract" link). */
const DOCS = [
  { key: "terms", href: "/terms", localized: true },
  { key: "privacy", href: "/privacy", localized: true },
  { key: "agreement", href: "/api/agreements/sample/investor", localized: false },
] as const;

export function DocumentsPanel() {
  const t = useTranslations("planDetail.documents");
  const linkClass = "inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand hover:underline";

  return (
    <div className="flex flex-col gap-5 rounded-xl border border-border-light bg-white p-7">
      <h3 className="text-[14px] font-bold uppercase tracking-[0.02em] text-ink">{t("heading")}</h3>

      <ul className="flex flex-col">
        {DOCS.map((doc, i) => (
          <li
            key={doc.key}
            className={`flex items-center justify-between gap-4 py-3 ${
              i < DOCS.length - 1 ? "border-b border-border-light" : ""
            }`}
          >
            <span className="text-[13px] font-semibold text-ink">{t(`items.${doc.key}`)}</span>
            {doc.localized ? (
              <Link href={doc.href} target="_blank" className={linkClass}>
                {t("view")}
                <ExternalLinkIcon />
              </Link>
            ) : (
              <a href={doc.href} target="_blank" rel="noopener" className={linkClass}>
                {t("view")}
                <ExternalLinkIcon />
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
