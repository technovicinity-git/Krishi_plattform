import { NextResponse } from "next/server";
import { getBranding } from "@/lib/site/branding";

export const runtime = "nodejs";

/**
 * Logos chosen in the console (CMS → Branding), for the app. Public.
 * A null logo means "use the logo built into the app".
 */
export async function GET() {
  const b = await getBranding();
  return NextResponse.json(
    {
      logoEn: b.custom.logo_en ? b.logos.en : null,
      logoBn: b.custom.logo_bn ? b.logos.bn : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
