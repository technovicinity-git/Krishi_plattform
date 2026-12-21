import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LegalView } from "@/components/legal/LegalView";
import { getLegal, toLang } from "@/lib/cms/content";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const page = await getLegal("privacy", toLang(locale));
  const t = await getTranslations({ locale, namespace: "metadata" });
  return { title: `${page.title} · ${t("title")}` };
}

/** Content comes from CMS → Privacy Policy. */
export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params;
  const page = await getLegal("privacy", toLang(locale));
  const t = await getTranslations({ locale, namespace: "legal" });
  const updated = page.updatedAt
    ? t("updated", {
        date: new Date(page.updatedAt).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB", {
          timeZone: "Asia/Dhaka",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      })
    : null;
  return <LegalView page={page} updatedLabel={updated} />;
}
