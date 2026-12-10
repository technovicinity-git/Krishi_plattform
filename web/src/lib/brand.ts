/** The wide site logo in the page's language: Bangla text for "bn", English otherwise. */
export function logoSrc(locale?: string | null): string {
  return locale === "bn" ? "/logo/hadiana-web-bn.webp" : "/logo/hadiana-web-en.webp";
}
