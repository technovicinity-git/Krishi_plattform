import { z } from "zod";

/**
 * What a person agrees to at sign-up. Terms and the privacy policy are
 * required; promotional messages are optional.
 */
export const consentFields = {
  acceptTerms: z.literal(true, { message: "Please accept the Terms and Conditions." }),
  acceptPrivacy: z.literal(true, { message: "Please confirm you have read the Privacy Policy." }),
  marketingOptIn: z.boolean().optional().default(false),
};

/** users columns recording the consents, stamped now. */
export function consentColumns(marketingOptIn: boolean) {
  const now = new Date().toISOString();
  return {
    terms_accepted_at: now,
    privacy_accepted_at: now,
    marketing_opt_in: marketingOptIn,
    marketing_opt_in_at: marketingOptIn ? now : null,
  };
}
