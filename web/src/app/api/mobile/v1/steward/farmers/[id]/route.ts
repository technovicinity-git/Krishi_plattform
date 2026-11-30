import { NextResponse } from "next/server";
import { requireMobileUser, json } from "@/lib/mobile/api";
import { batchSummaries } from "@/lib/mobile/batches";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/** Steward: one of their farmers, with NID, address and the batches they look after for this steward. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireMobileUser();
  if (user instanceof Response) return user;
  if (user.role !== "steward") return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  const { id } = await params;
  const db = createAdminClient();
  const { data: farmer } = await db
    .from("users")
    .select("id, full_name, phone, email, status, created_at, phone_verified_at")
    .eq("id", id)
    .eq("role", "farmer")
    .eq("assigned_steward_id", user.id)
    .maybeSingle();
  if (!farmer) return NextResponse.json({ error: "Farmer not found" }, { status: 404 });

  const [{ data: kyc }, { data: batchRows }] = await Promise.all([
    db.from("kyc_profiles").select("nid_number, present_address").eq("user_id", id).maybeSingle(),
    db
      .from("investments")
      .select("id, offering:steward_plan_offerings!offering_id!inner ( steward_id )")
      .eq("farmer_id", id)
      .eq("offering.steward_id", user.id),
  ]);

  return json({
    farmer: {
      id: farmer.id,
      fullName: farmer.full_name,
      phone: farmer.phone,
      email: farmer.email,
      status: farmer.status,
      createdAt: farmer.created_at,
      activatedAt: farmer.phone_verified_at,
      nidNumber: kyc?.nid_number ?? null,
      address: kyc?.present_address ?? null,
    },
    batches: await batchSummaries((batchRows ?? []).map((b) => b.id), "steward"),
  });
}
