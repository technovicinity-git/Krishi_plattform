import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  // Every localized page gets its locale from the [locale] segment or the
  // middleware. No locale at all means a page outside [locale], i.e. the
  // English-only admin console. Its layout's setRequestLocale("en") isn't
  // seen when a page renders without the layout (client-side navigation), so
  // falling back to the Bangla default showed Bangla text there.
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : requested === undefined
      ? "en"
      : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});