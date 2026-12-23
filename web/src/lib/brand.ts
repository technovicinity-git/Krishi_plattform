/** Built-in logos, used until an admin uploads others (CMS → Branding). */
export const DEFAULT_LOGOS = {
  en: "/logo/hadiana-logo-en.webp",
  bn: "/logo/hadiana-logo-bn.webp",
} as const;

export const DEFAULT_FAVICON = "/favicon.ico";
export const DEFAULT_ICON = "/brand/icon.png";
export const DEFAULT_APPLE_ICON = "/brand/apple-icon.png";

export interface LogoUrls {
  en: string;
  bn: string;
}

/** The wide site logo in the page's language: Bangla for "bn", English otherwise. */
export function logoSrc(locale?: string | null, logos: LogoUrls = DEFAULT_LOGOS): string {
  return locale === "bn" ? logos.bn : logos.en;
}
