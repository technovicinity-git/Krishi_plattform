import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentAdmin } from "@/lib/admin/current-admin";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { endAllSessions, setSessionCookie } from "@/lib/auth/session";
import { logAdminAction } from "@/lib/admin/audit";

export const runtime = "nodejs";

const MAX_FAILED = 5;
const WINDOW_MINUTES = 15;

const schema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(12, "Admin passwords must be at least 12 characters")
    .max(200, "Password is too long")
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/\d/, "Password must contain a number"),
});

/**
 * Admin changes their own password. Signs out every other browser; this one
 * stays signed in. Wrong current passwords count toward the login lockout.
 */
export async function POST(request: Request) {
  const me = await getCurrentAdmin();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { currentPassword, newPassword } = parsed.data;
  if (currentPassword === newPassword) {
    return NextResponse.json({ error: "The new password must be different" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: row } = await db.from("users").select("email, password_hash").eq("id", me.id).single();
  if (!row?.password_hash || !row.email) {
    return NextResponse.json({ error: "No password set for this account" }, { status: 400 });
  }
  const email = row.email.toLowerCase();

  const since = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();
  const { count: failed } = await db
    .from("admin_login_attempts")
    .select("*", { count: "exact", head: true })
    .eq("email", email)
    .eq("succeeded", false)
    .gte("created_at", since);
  if ((failed ?? 0) >= MAX_FAILED) {
    return NextResponse.json({ error: "Too many wrong passwords. Try again in 15 minutes." }, { status: 429 });
  }

  if (!(await verifyPassword(currentPassword, row.password_hash))) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    await db.from("admin_login_attempts").insert({ email, ip_address: ip, succeeded: false });
    await logAdminAction({ adminId: me.id, action: "admin.password.change_failed", targetType: "user", targetId: me.id, request });
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 401 });
  }

  const { error } = await db.from("users").update({ password_hash: await hashPassword(newPassword) }).eq("id", me.id);
  if (error) {
    console.error("[admin/account/password] update failed:", error);
    return NextResponse.json({ error: "Failed to update password" }, { status: 500 });
  }

  const v = await endAllSessions(me.id);
  await logAdminAction({ adminId: me.id, action: "admin.password.changed", targetType: "user", targetId: me.id, request });

  const response = NextResponse.json({ success: true });
  await setSessionCookie(response, { sub: me.id, role: "admin", v });
  return response;
}
