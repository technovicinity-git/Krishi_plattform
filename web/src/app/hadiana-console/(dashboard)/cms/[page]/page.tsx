import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/current-admin";
import { BackLink } from "@/components/ui/BackLink";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import { SectionEditor, type FieldDef } from "@/components/admin/cms/SectionEditor";
import { LEGAL_DEFAULTS } from "@/lib/cms/legal-defaults";
import {
  PAGE_INFO,
  defaultHeroImage,
  defaultHeroText,
  isHeroPage,
  isLegalPage,
  readSection,
  type HeroText,
  type LegalText,
} from "@/lib/cms/content";
import { siteAssetUrl } from "@/lib/site/assets";

export const dynamic = "force-dynamic";

const HERO_FORM: FieldDef[] = [
  { key: "tag", label: "Tag", hint: "Small label above the heading." },
  { key: "heading", label: "Heading", hint: "Each line of the box is one line of the heading.", rows: 3 },
  { key: "subline", label: "Sub-heading", hint: "Optional line under the heading. Leave empty to hide it.", rows: 2 },
  { key: "paragraph", label: "Paragraph", rows: 4 },
  { key: "ctaPrimaryLabel", label: "Main button text" },
  { key: "ctaPrimaryHref", label: "Main button link", hint: "A page on this site, e.g. /plans, or a full https:// address.", shared: true },
  { key: "ctaSecondaryLabel", label: "Second button text" },
  { key: "ctaSecondaryHref", label: "Second button link", shared: true },
  { key: "imageAlt", label: "Image description", hint: "Read aloud by screen readers; shown if the image can't load." },
];

const LEGAL_FORM: FieldDef[] = [
  { key: "title", label: "Title" },
  { key: "intro", label: "Introduction", hint: "Short line under the title.", rows: 2 },
  {
    key: "body",
    label: "Content",
    hint: 'Start a line with "## " for a heading, "### " for a sub-heading and "- " for a bullet point. Leave a blank line between paragraphs.',
    rows: 28,
  },
];

const asRecord = (v: HeroText | LegalText) => ({ ...v }) as unknown as Record<string, string>;

export default async function CmsPageEditor({ params }: { params: Promise<{ page: string }> }) {
  await requireAdmin();
  const { page } = await params;
  const back = <BackLink href="/hadiana-console/cms" localized={false}>CMS</BackLink>;

  if (isHeroPage(page)) {
    const [row, en, bn] = await Promise.all([
      readSection(page, "hero"),
      defaultHeroText(page, "en"),
      defaultHeroText(page, "bn"),
    ]);
    const defaults = { en: asRecord(en), bn: asRecord(bn) };
    const merged = {
      en: { ...defaults.en, ...(row?.content?.en ?? {}) },
      bn: { ...defaults.bn, ...(row?.content?.bn ?? {}) },
    };
    const image = row?.content?.image;
    return (
      <div className="flex flex-col gap-6">
        <PageHeader back={back} eyebrow={`CMS · ${PAGE_INFO[page].label}`} title="Hero section" description={`The first section of ${PAGE_INFO[page].path}: tag, heading, text, buttons and image.`} />
        <Panel title="More sections" description="Other sections of this page will be editable here later.">
          <p className="text-[13px] text-ink-muted">For now only the hero section is managed from the CMS.</p>
        </Panel>
        <SectionEditor
          page={page}
          section="hero"
          fields={HERO_FORM}
          initial={merged}
          defaults={defaults}
          image={{
            currentUrl: image ? siteAssetUrl(image) : defaultHeroImage(page),
            custom: Boolean(image),
            builtinUrl: defaultHeroImage(page),
          }}
          publicPath={PAGE_INFO[page].path}
        />
      </div>
    );
  }

  if (isLegalPage(page)) {
    const row = await readSection(page, "body");
    const defaults = { en: asRecord(LEGAL_DEFAULTS[page].en), bn: asRecord(LEGAL_DEFAULTS[page].bn) };
    const merged = {
      en: { ...defaults.en, ...(row?.content?.en ?? {}) },
      bn: { ...defaults.bn, ...(row?.content?.bn ?? {}) },
    };
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          back={back}
          eyebrow="CMS · Legal"
          title={PAGE_INFO[page].label}
          description={
            row
              ? `The whole ${PAGE_INFO[page].path} page. Last saved ${new Date(row.updated_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}.`
              : `The whole ${PAGE_INFO[page].path} page. It shows the built-in starter text until you save. Have it checked by a lawyer.`
          }
        />
        <SectionEditor page={page} section="body" fields={LEGAL_FORM} initial={merged} defaults={defaults} publicPath={PAGE_INFO[page].path} />
      </div>
    );
  }

  notFound();
}
