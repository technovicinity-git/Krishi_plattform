import { getLocale, getTranslations } from "next-intl/server";
import { NotFoundView } from "@/components/NotFoundView";

/** 404 inside the Bangla/English site (a page called notFound(), e.g. an unknown plan). */
export default async function LocaleNotFound() {
  const [t, locale] = await Promise.all([getTranslations("notFound"), getLocale()]);
  const prefix = locale === "en" ? "/en" : "";
  return (
    <NotFoundView
      title={t("title")}
      body={t("body")}
      primary={{ href: prefix || "/", label: t("home") }}
      secondary={{ href: `${prefix}/plans`, label: t("plans") }}
      homeHref={prefix || "/"}
      locale={locale}
    />
  );
}
