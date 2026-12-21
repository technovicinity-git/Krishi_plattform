import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentAdmin } from "@/lib/admin/current-admin";
import { logAdminAction } from "@/lib/admin/audit";
import { removeSiteAssets, uploadSiteAsset } from "@/lib/site/assets";
import {
  HERO_FIELDS,
  LANGS,
  LEGAL_FIELDS,
  isHeroPage,
  isLegalPage,
  readSection,
} from "@/lib/cms/content";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FIELD = 200_000;

/** A button link must stay on this site ("/…") or be a full https address. */
function badLink(v: string): boolean {
  if (!v) return false;
  if (v.startsWith("/") && !v.startsWith("//")) return false;
  return !/^https:\/\/[^\s]+$/i.test(v);
}

/**
 * Saves one CMS section. Multipart form: section ("hero" or "body"),
 * content (JSON { en: {...}, bn: {...} }), and for a hero an optional image
 * file or reset_image=1. Empty fields mean "use the built-in text".
 */
export async function POST(request: Request, { params }: { params: Promise<{ page: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { page } = await params;
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form" }, { status: 400 });
  }
  const section = String(form.get("section") ?? "");

  let fields: string[];
  if (isHeroPage(page) && section === "hero") fields = HERO_FIELDS;
  else if (isLegalPage(page) && section === "body") fields = LEGAL_FIELDS;
  else return NextResponse.json({ error: "Unknown page or section" }, { status: 404 });

  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("content") ?? "{}"));
  } catch {
    return NextResponse.json({ error: "Invalid content" }, { status: 400 });
  }

  // Keep only known fields, as trimmed strings.
  const content: { en: Record<string, string>; bn: Record<string, string>; image?: string | null } = { en: {}, bn: {} };
  for (const lang of LANGS) {
    const src = (raw as Record<string, Record<string, unknown>> | null)?.[lang] ?? {};
    for (const f of fields) {
      const v = src[f];
      if (typeof v !== "string") continue;
      const value = f === "body" || f === "heading" || f === "paragraph" ? v.replace(/\r\n/g, "\n").trim() : v.trim();
      if (value.length > MAX_FIELD) return NextResponse.json({ error: `${f} is too long` }, { status: 400 });
      if ((f === "ctaPrimaryHref" || f === "ctaSecondaryHref") && badLink(value)) {
        return NextResponse.json(
          { error: `Button link "${value}" must start with / (a page on this site) or https://` },
          { status: 400 },
        );
      }
      if (value) content[lang][f] = value;
    }
  }

  const existing = await readSection(page, section);
  const oldImage = existing?.content?.image ?? null;
  let newImage: string | null = oldImage;
  let uploaded: string | null = null;

  if (section === "hero") {
    const file = form.get("image");
    if (file instanceof File && file.size > 0) {
      const up = await uploadSiteAsset(file, `cms/${page}`);
      if (!up.ok) return NextResponse.json({ error: `Image: ${up.error}` }, { status: 400 });
      uploaded = newImage = up.path;
    } else if (form.get("reset_image") === "1") {
      newImage = null;
    }
    content.image = newImage;
  }

  const { error } = await createAdminClient()
    .from("cms_sections")
    .upsert({ page, section, content, updated_at: new Date().toISOString(), updated_by: admin.id });
  if (error) {
    console.error("[cms] save failed:", error);
    if (uploaded) await removeSiteAssets([uploaded]);
    return NextResponse.json({ error: "Could not save. Has the latest database migration been run?" }, { status: 500 });
  }
  if (oldImage && oldImage !== newImage) await removeSiteAssets([oldImage]);

  await logAdminAction({
    adminId: admin.id,
    action: "cms.update",
    targetType: "cms_section",
    targetId: `${page}/${section}`,
    request,
  });

  revalidatePath("/", "layout");
  return NextResponse.json({ success: true });
}
