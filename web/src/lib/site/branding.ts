import { cache } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  DEFAULT_APPLE_ICON,
  DEFAULT_FAVICON,
  DEFAULT_ICON,
  DEFAULT_LOGOS,
  type LogoUrls,
} from "@/lib/brand";
import { siteAssetUrl } from "./assets";

/** What site_settings 'branding' stores: storage paths in site-assets. */
export interface BrandingPaths {
  logo_en?: string | null;
  logo_bn?: string | null;
  favicon?: string | null;
}

export interface Branding {
  logos: LogoUrls;
  /** Uploaded favicon, or null for the built-in icons. */
  favicon: string | null;
  /** True when an admin uploaded this file (false = built-in). */
  custom: { logo_en: boolean; logo_bn: boolean; favicon: boolean };
}

export const BRANDING_KEY = "branding";

export async function readBrandingPaths(): Promise<BrandingPaths> {
  try {
    const { data, error } = await createAdminClient()
      .from("site_settings")
      .select("value")
      .eq("key", BRANDING_KEY)
      .maybeSingle();
    if (error) throw error;
    return (data?.value as BrandingPaths | undefined) ?? {};
  } catch (err) {
    // Missing table (migration not run yet) or database down: built-in files.
    console.error("[branding] read failed, using built-in logos:", err);
    return {};
  }
}

/** Logos and favicon for this request (one database read per request). */
export const getBranding = cache(async (): Promise<Branding> => {
  // Read at request time, never baked in at build: admins change these live.
  await connection();
  const paths = await readBrandingPaths();
  return {
    logos: {
      en: paths.logo_en ? siteAssetUrl(paths.logo_en) : DEFAULT_LOGOS.en,
      bn: paths.logo_bn ? siteAssetUrl(paths.logo_bn) : DEFAULT_LOGOS.bn,
    },
    favicon: paths.favicon ? siteAssetUrl(paths.favicon) : null,
    custom: {
      logo_en: Boolean(paths.logo_en),
      logo_bn: Boolean(paths.logo_bn),
      favicon: Boolean(paths.favicon),
    },
  };
});

/** The icons part of page metadata: the uploaded favicon, else the built-in set. */
export async function brandingIcons(): Promise<Metadata["icons"]> {
  const { favicon } = await getBranding();
  if (favicon) return { icon: [{ url: favicon }], shortcut: [favicon], apple: [{ url: favicon }] };
  return {
    icon: [{ url: DEFAULT_FAVICON, sizes: "any" }, { url: DEFAULT_ICON, type: "image/png" }],
    apple: [{ url: DEFAULT_APPLE_ICON }],
  };
}
