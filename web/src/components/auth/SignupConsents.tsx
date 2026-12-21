"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { FormCheckbox } from "./FormCheckbox";

export interface Consents {
  terms: boolean;
  privacy: boolean;
  marketing: boolean;
}

export const NO_CONSENTS: Consents = { terms: false, privacy: false, marketing: false };

/** Terms and privacy must both be ticked; promotional messages are optional. */
export function consentsComplete(c: Consents): boolean {
  return c.terms && c.privacy;
}

/** The API fields for a sign-up request. */
export function consentBody(c: Consents) {
  return { acceptTerms: c.terms, acceptPrivacy: c.privacy, marketingOptIn: c.marketing };
}

const linkClass = "font-semibold text-brand underline";

/** Sign-up agreements: Terms and Conditions, Privacy Policy, promotional messages. */
export function SignupConsents({ value, onChange }: { value: Consents; onChange: (c: Consents) => void }) {
  const t = useTranslations("auth.consents");
  // Opened in a new tab so the half-filled form is kept.
  const terms = (chunks: React.ReactNode) => (
    <Link href="/terms" target="_blank" className={linkClass}>
      {chunks}
    </Link>
  );
  const privacy = (chunks: React.ReactNode) => (
    <Link href="/privacy" target="_blank" className={linkClass}>
      {chunks}
    </Link>
  );

  return (
    <div className="flex flex-col gap-4 rounded-[10px] border border-border-light bg-white/60 p-4">
      <p className="text-[13.5px] leading-[1.55] text-ink-secondary">{t.rich("notice", { terms, privacy })}</p>
      <FormCheckbox id="consent-terms" checked={value.terms} onChange={(v) => onChange({ ...value, terms: v })}>
        {t.rich("terms", { link: terms })}
      </FormCheckbox>
      <FormCheckbox id="consent-privacy" checked={value.privacy} onChange={(v) => onChange({ ...value, privacy: v })}>
        {t.rich("privacy", { link: privacy })}
      </FormCheckbox>
      <FormCheckbox id="consent-marketing" checked={value.marketing} onChange={(v) => onChange({ ...value, marketing: v })}>
        {t("marketing")} <span className="text-[12px] text-ink-muted">({t("optional")})</span>
      </FormCheckbox>
    </div>
  );
}
