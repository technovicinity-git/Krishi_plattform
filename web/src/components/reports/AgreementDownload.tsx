import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/cn";
import { NavIcon } from "@/components/dashboard/NavIcon";

type Kind = "agreement" | "assignmentRecord" | "supervisorAgreement";

/**
 * Downloads an agreement filled from the records (English only, like the
 * client's text). `href` is an /api/agreements/... path.
 */
export async function AgreementDownload({
  href,
  kind = "agreement",
  label,
  className,
}: {
  href: string;
  kind?: Kind;
  /** Overrides the translated label (the English-only admin console). */
  label?: string;
  className?: string;
}) {
  const t = await getTranslations("app.reports");
  return (
    <a
      href={href}
      download
      className={cn(
        "inline-flex h-[38px] items-center gap-2 rounded-[8px] border border-border-light bg-white px-4 text-[13px] font-semibold text-ink-nav transition-colors hover:border-brand/50 hover:bg-brand-tint/50",
        className,
      )}
    >
      <NavIcon name="clipboard" className="h-4 w-4 text-brand" />
      {label ?? t(kind)}
    </a>
  );
}
