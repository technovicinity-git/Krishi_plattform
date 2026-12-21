import { createAdminClient } from "@/lib/supabase/admin";

/** Public bucket for logos, favicon and CMS images. */
export const SITE_ASSETS_BUCKET = "site-assets";

/** Public URL of a file in the site-assets bucket. */
export function siteAssetUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${SITE_ASSETS_BUCKET}/${path}`;
}

const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
};

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const ICON_TYPES = [...IMAGE_TYPES, "image/x-icon", "image/vnd.microsoft.icon"];
export const MAX_ASSET_BYTES = 5 * 1024 * 1024;

/**
 * Uploads an image to site-assets under a new, unique name (so browsers and
 * the app never show a cached old file) and returns its storage path.
 */
export async function uploadSiteAsset(
  file: File,
  folder: string,
  allowed: string[] = IMAGE_TYPES,
): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  // Some browsers send .ico files with an empty type.
  const type = file.type || (file.name.toLowerCase().endsWith(".ico") ? "image/x-icon" : "");
  if (!allowed.includes(type)) {
    return { ok: false, error: `Unsupported file type. Use ${allowed.map((t) => TYPES[t]).filter((v, i, a) => a.indexOf(v) === i).join(", ").toUpperCase()}.` };
  }
  if (file.size === 0) return { ok: false, error: "The file is empty." };
  if (file.size > MAX_ASSET_BYTES) return { ok: false, error: "The file is larger than 5 MB." };

  const path = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${TYPES[type]}`;
  const db = createAdminClient();
  const { error } = await db.storage
    .from(SITE_ASSETS_BUCKET)
    .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: type, upsert: false });
  if (error) {
    console.error("[site-assets] upload failed:", error);
    return { ok: false, error: "Upload failed. Please try again." };
  }
  return { ok: true, path };
}

/** Removes files that are no longer used. Never throws. */
export async function removeSiteAssets(paths: (string | null | undefined)[]): Promise<void> {
  const list = paths.filter((p): p is string => Boolean(p));
  if (list.length === 0) return;
  try {
    await createAdminClient().storage.from(SITE_ASSETS_BUCKET).remove(list);
  } catch (err) {
    console.error("[site-assets] remove failed:", err);
  }
}
