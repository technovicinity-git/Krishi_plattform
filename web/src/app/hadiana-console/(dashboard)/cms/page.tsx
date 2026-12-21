import Link from "next/link";
import { requireAdmin } from "@/lib/admin/current-admin";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import { HERO_PAGES, LEGAL_PAGES, PAGE_INFO } from "@/lib/cms/content";

export const dynamic = "force-dynamic";

function CmsLink({ href, title, hint }: { href: string; title: string; hint: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-4 rounded-xl border border-border-light px-4 py-3 transition-colors hover:border-brand hover:bg-cream"
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-[13.5px] font-semibold text-ink">{title}</span>
        <span className="text-[12px] text-ink-muted">{hint}</span>
      </span>
      <span aria-hidden className="text-[16px] text-ink-muted">›</span>
    </Link>
  );
}

export default async function CmsIndexPage() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="CMS"
        title="Website content"
        description="Logos and the content of the public pages, in English and Bangla. Anything you leave empty shows the built-in text."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Branding">
          <CmsLink href="/hadiana-console/cms/branding" title="Logos and favicon" hint="English and Bangla logo (website and app), browser tab icon" />
        </Panel>
        <Panel title="Pages" description="For now each page has its hero section. More sections will follow.">
          <div className="flex flex-col gap-2.5">
            {HERO_PAGES.map((p) => (
              <CmsLink key={p} href={`/hadiana-console/cms/${p}`} title={PAGE_INFO[p].label} hint={`Hero section · ${PAGE_INFO[p].path}`} />
            ))}
          </div>
        </Panel>
        <Panel title="Legal pages" description="Linked in the footer and on the sign-up forms.">
          <div className="flex flex-col gap-2.5">
            {LEGAL_PAGES.map((p) => (
              <CmsLink key={p} href={`/hadiana-console/cms/${p}`} title={PAGE_INFO[p].label} hint={`Whole page · ${PAGE_INFO[p].path}`} />
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
