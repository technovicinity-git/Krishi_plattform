import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentAdmin } from "@/lib/admin/current-admin";
import { logAdminAction } from "@/lib/admin/audit";

export const runtime = "nodejs";

const schema = z.object({
  fullName: z.string().trim().min(2, "Name is too short").max(80, "Name is too long"),
});

/** Admin changes their own display name. */
export async function PATCH(request: Request) {
  const me = await getCurrentAdmin();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const { error } = await createAdminClient().from("users").update({ full_name: parsed.data.fullName }).eq("id", me.id);
  if (error) {
    console.error("[admin/account/profile] update failed:", error);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
  await logAdminAction({
    adminId: me.id,
    action: "admin.profile.updated",
    targetType: "user",
    targetId: me.id,
    metadata: { from: me.fullName, to: parsed.data.fullName },
    request,
  });
  return NextResponse.json({ success: true });
}
