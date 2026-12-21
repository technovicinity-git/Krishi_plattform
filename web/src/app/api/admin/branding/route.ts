import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentAdmin } from "@/lib/admin/current-admin";
import { logAdminAction } from "@/lib/admin/audit";
import { ICON_TYPES, IMAGE_TYPES, removeSiteAssets, uploadSiteAsset } from "@/lib/site/assets";
import { BRANDING_KEY, readBrandingPaths, type BrandingPaths } from "@/lib/site/branding";

export const runtime = "nodejs";
export const maxDuration = 60;

const SLOTS = [
  { key: "logo_en", folder: "logos", types: IMAGE_TYPES },
  { key: "logo_bn", folder: "logos", types: IMAGE_TYPES },
  { key: "favicon", folder: "favicon", types: ICON_TYPES },
] as const;

/**
 * Saves the logos and favicon (CMS → Branding). Multipart form:
 * a file in logo_en / logo_bn / favicon replaces it; reset_<slot>=1 goes back
 * to the built-in file.
 */
export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form" }, { status: 400 });
  }

  const current = await readBrandingPaths();
  const next: BrandingPaths = { ...current };
  const uploaded: string[] = [];
  const replaced: (string | null | undefined)[] = [];
  const changed: string[] = [];

  for (const slot of SLOTS) {
    const file = form.get(slot.key);
    if (file instanceof File && file.size > 0) {
      const up = await uploadSiteAsset(file, slot.folder, [...slot.types]);
      if (!up.ok) {
        await removeSiteAssets(uploaded);
        return NextResponse.json({ error: `${slot.key.replace("_", " ")}: ${up.error}` }, { status: 400 });
      }
      uploaded.push(up.path);
      replaced.push(current[slot.key]);
      next[slot.key] = up.path;
      changed.push(slot.key);
    } else if (form.get(`reset_${slot.key}`) === "1" && current[slot.key]) {
      replaced.push(current[slot.key]);
      next[slot.key] = null;
      changed.push(`${slot.key} (reset)`);
    }
  }

  if (changed.length === 0) return NextResponse.json({ success: true });

  const { error } = await createAdminClient()
    .from("site_settings")
    .upsert({ key: BRANDING_KEY, value: next, updated_at: new Date().toISOString(), updated_by: admin.id });
  if (error) {
    console.error("[branding] save failed:", error);
    await removeSiteAssets(uploaded);
    return NextResponse.json({ error: "Could not save. Has the latest database migration been run?" }, { status: 500 });
  }
  await removeSiteAssets(replaced);

  await logAdminAction({
    adminId: admin.id,
    action: "branding.update",
    targetType: "site_settings",
    targetId: BRANDING_KEY,
    metadata: { changed },
    request,
  });

  revalidatePath("/", "layout");
  return NextResponse.json({ success: true });
}
