import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/auth/current-user";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { endAllSessions, isMobileClient, mobileToken, setSessionCookie } from "@/lib/auth/session";

export const runtime = "nodejs";

const schema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/\d/, "Password must contain a number"),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    // Admins change their password in the console (longer rule, audit-logged).
    if (user.role === "admin") {
      return NextResponse.json({ error: "Use Hadiana Console → Settings" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { data: row } = await admin
      .from("users")
      .select("password_hash")
      .eq("id", user.id)
      .single();

    if (!row?.password_hash) {
      return NextResponse.json(
        { error: "No password set for this account" },
        { status: 400 },
      );
    }

    const ok = await verifyPassword(parsed.data.currentPassword, row.password_hash);
    if (!ok) {
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 401 },
      );
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    const { error } = await admin
      .from("users")
      .update({ password_hash: newHash })
      .eq("id", user.id);

    if (error) {
      console.error("[account/change-password] update failed:", error);
      return NextResponse.json(
        { error: "Failed to update password" },
        { status: 500 },
      );
    }

    // Sign out every other browser and phone; this device stays signed in.
    const v = await endAllSessions(user.id);
    const session = { sub: user.id, role: user.role, v };
    if (isMobileClient(request)) {
      return NextResponse.json({ success: true, token: await mobileToken(session) });
    }
    const response = NextResponse.json({ success: true });
    await setSessionCookie(response, session);
    return response;
  } catch (err) {
    console.error("[account/change-password] unexpected:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}