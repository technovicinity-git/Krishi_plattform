import { requireAdmin } from "@/lib/admin/current-admin";
import { BackLink } from "@/components/ui/BackLink";
import { PageHeader } from "@/components/dashboard/ui";
import { BrandingForm } from "@/components/admin/cms/BrandingForm";
import { DEFAULT_ICON } from "@/lib/brand";
import { getBranding } from "@/lib/site/branding";

export const dynamic = "force-dynamic";

export default async function BrandingPage() {
  await requireAdmin();
  const b = await getBranding();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={<BackLink href="/hadiana-console/cms" localized={false}>CMS</BackLink>}
        eyebrow="CMS"
        title="Logos and favicon"
        description="The website and the mobile app show the logo in the page's language. The app's home-screen icon is part of the app itself and changes only with a new app release."
      />
      <BrandingForm
        current={{
          logo_en: { url: b.logos.en, custom: b.custom.logo_en },
          logo_bn: { url: b.logos.bn, custom: b.custom.logo_bn },
          favicon: { url: b.favicon ?? DEFAULT_ICON, custom: b.custom.favicon },
        }}
      />
    </div>
  );
}
