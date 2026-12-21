import { cache } from "react";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteAssetUrl } from "@/lib/site/assets";
import { LEGAL_DEFAULTS } from "./legal-defaults";

/**
 * CMS content: page sections the admin edits in the console (CMS group).
 *
 * Each section is one cms_sections row, { en: {...}, bn: {...}, image? }.
 * Anything missing or left empty falls back to the text shipped with the
 * site (the translation files, or legal-defaults.ts), so a page never breaks
 * because nothing has been saved yet.
 */

export type Lang = "en" | "bn";
export const LANGS: Lang[] = ["en", "bn"];

/** Marketing pages with a hero section. */
export const HERO_PAGES = ["home", "how-it-works", "stewards", "about"] as const;
export type HeroPage = (typeof HERO_PAGES)[number];

/** Legal pages: the whole page is one "body" section. */
export const LEGAL_PAGES = ["privacy", "terms"] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];

export type CmsPage = HeroPage | LegalPage;

export function isHeroPage(p: string): p is HeroPage {
  return (HERO_PAGES as readonly string[]).includes(p);
}
export function isLegalPage(p: string): p is LegalPage {
  return (LEGAL_PAGES as readonly string[]).includes(p);
}

/** Console labels and public address of each page. */
export const PAGE_INFO: Record<CmsPage, { label: string; path: string }> = {
  home: { label: "Home", path: "/" },
  "how-it-works": { label: "How it works", path: "/how-it-works" },
  stewards: { label: "Supervisors", path: "/stewards" },
  about: { label: "About", path: "/about" },
  privacy: { label: "Privacy Policy", path: "/privacy" },
  terms: { label: "Terms and Conditions", path: "/terms" },
};

// ─── Hero ─────────────────────────────────────────────────────────────────────

export interface HeroText {
  tag: string;
  /** One line per heading line. */
  heading: string;
  /** Short line under the heading (shown only when filled). */
  subline: string;
  paragraph: string;
  ctaPrimaryLabel: string;
  ctaPrimaryHref: string;
  ctaSecondaryLabel: string;
  ctaSecondaryHref: string;
  imageAlt: string;
}

export const HERO_FIELDS: (keyof HeroText)[] = [
  "tag",
  "heading",
  "subline",
  "paragraph",
  "ctaPrimaryLabel",
  "ctaPrimaryHref",
  "ctaSecondaryLabel",
  "ctaSecondaryHref",
  "imageAlt",
];

export interface Hero extends HeroText {
  /** Heading split into lines. */
  headingLines: string[];
  imageUrl: string;
}

/** Built-in hero image and button links per page. */
const HERO_BUILTIN: Record<HeroPage, { namespace: string; image: string; primary: string; secondary: string }> = {
  home: { namespace: "home.hero", image: "/images/hero-image-wrapper.png", primary: "/plans", secondary: "/how-it-works" },
  "how-it-works": { namespace: "howItWorks.hero", image: "/images/hero-image-container.png", primary: "/plans", secondary: "/stewards" },
  stewards: { namespace: "stewardsPage.hero", image: "/images/hero-image-container.png", primary: "/plans", secondary: "/how-it-works" },
  about: { namespace: "aboutPage.hero", image: "/images/why-visual.png", primary: "/plans", secondary: "/how-it-works" },
};

/** The hero text shipped with the site, from the translation files. */
export async function defaultHeroText(page: HeroPage, lang: Lang): Promise<HeroText> {
  const b = HERO_BUILTIN[page];
  const t = await getTranslations({ locale: lang, namespace: b.namespace });
  const opt = (key: string) => (t.has(key) ? t(key) : "");
  const lines = ["headlineLine1", "headlineLine2", "headlineLine3", "headingLine1", "headingLine2"]
    .map(opt)
    .filter(Boolean);
  return {
    tag: opt("tag"),
    heading: lines.join("\n"),
    subline: opt("subline"),
    paragraph: opt("paragraph"),
    ctaPrimaryLabel: opt("ctaPrimary"),
    ctaPrimaryHref: b.primary,
    ctaSecondaryLabel: opt("ctaSecondary"),
    ctaSecondaryHref: b.secondary,
    imageAlt: opt("imageAlt"),
  };
}

export function defaultHeroImage(page: HeroPage): string {
  return HERO_BUILTIN[page].image;
}

// ─── Legal pages ──────────────────────────────────────────────────────────────

export interface LegalText {
  title: string;
  /** Short line under the title. */
  intro: string;
  /** Simple text: "## " starts a heading, "- " a bullet, a blank line a new paragraph. */
  body: string;
}

export const LEGAL_FIELDS: (keyof LegalText)[] = ["title", "intro", "body"];

export interface Legal extends LegalText {
  /** When an admin last saved it, or null for the built-in text. */
  updatedAt: string | null;
}

// ─── Storage ──────────────────────────────────────────────────────────────────

export interface SectionRow {
  content: { en?: Record<string, string>; bn?: Record<string, string>; image?: string | null };
  updated_at: string;
}

/** One saved section, or null when none is saved (or the table is missing). */
export const readSection = cache(async (page: string, section: string): Promise<SectionRow | null> => {
  try {
    const { data, error } = await createAdminClient()
      .from("cms_sections")
      .select("content, updated_at")
      .eq("page", page)
      .eq("section", section)
      .maybeSingle();
    if (error) throw error;
    return (data as SectionRow | null) ?? null;
  } catch (err) {
    console.error(`[cms] read ${page}/${section} failed, using built-in text:`, err);
    return null;
  }
});

/** Saved values win; empty or missing ones fall back to the defaults. */
function merge<T extends object>(defaults: T, saved: Record<string, string> | undefined, fields: (keyof T)[]): T {
  const out = { ...defaults };
  for (const f of fields) {
    const v = saved?.[f as string];
    if (typeof v === "string" && v.trim() !== "") (out as Record<string, unknown>)[f as string] = v;
  }
  return out;
}

/** The hero shown on a page, in one language. Read at request time. */
export async function getHero(page: HeroPage, lang: Lang): Promise<Hero> {
  await connection();
  const [row, defaults] = await Promise.all([readSection(page, "hero"), defaultHeroText(page, lang)]);
  const text = merge(defaults, row?.content?.[lang], HERO_FIELDS);
  const image = row?.content?.image;
  return {
    ...text,
    headingLines: text.heading.split(/\r?\n/).map((l) => l.trim()).filter(Boolean),
    imageUrl: image ? siteAssetUrl(image) : defaultHeroImage(page),
  };
}

/** A legal page in one language. Read at request time. */
export async function getLegal(page: LegalPage, lang: Lang): Promise<Legal> {
  await connection();
  const row = await readSection(page, "body");
  const text = merge(LEGAL_DEFAULTS[page][lang], row?.content?.[lang], LEGAL_FIELDS);
  return { ...text, updatedAt: row?.updated_at ?? null };
}

export function toLang(locale: string): Lang {
  return locale === "bn" ? "bn" : "en";
}
