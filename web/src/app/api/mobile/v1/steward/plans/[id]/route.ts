import { NextResponse } from "next/server";
import { requireMobileUser, json } from "@/lib/mobile/api";
import { batchSummaries } from "@/lib/mobile/batches";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/**
 * Steward: one of their plan offerings, with the plan's terms, the interests
 * investors sent for it and the batches it produced.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireMobileUser();
  if (user instanceof Response) return user;
  if (user.role !== "steward") return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  const { id } = await params;
  const db = createAdminClient();
  const { data } = await db
    .from("steward_plan_offerings")
    .select(`
      id, units_offered, units_funded, status, rejection_reason, created_at,
      investment_plans (
        name_en, name_bn, status, unit_price, duration_months, estimated_roi_min, estimated_roi_max,
        livestock_categories ( name_en, name_bn ),
        districts ( name_en, name_bn )
      )
    `)
    .eq("id", id)
    .eq("steward_id", user.id)
    .maybeSingle();
  if (!data) return NextResponse.json({ error: "Plan not found" }, { status: 404 });

  type Named = { name_en: string | null; name_bn: string | null } | null;
  const o = data as unknown as {
    id: string; units_offered: number; units_funded: number; status: string; rejection_reason: string | null; created_at: string;
    investment_plans: {
      name_en: string | null; name_bn: string | null; status: string; unit_price: number | string;
      duration_months: number; estimated_roi_min: number | string; estimated_roi_max: number | string;
      livestock_categories: Named; districts: Named;
    } | null;
  };
  const plan = o.investment_plans;

  const [{ data: interestRows }, { data: batchRows }] = await Promise.all([
    db
      .from("investment_interests")
      .select("id, reference, status, requested_units, created_at, guest_name, investor:users!investor_id ( full_name )")
      .eq("offering_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    db.from("investments").select("id").eq("offering_id", id),
  ]);
  type InterestRow = {
    id: string; reference: string; status: string; requested_units: number; created_at: string;
    guest_name: string | null; investor: { full_name: string | null } | null;
  };

  return json({
    plan: {
      id: o.id,
      status: o.status,
      rejectionReason: o.rejection_reason,
      unitsOffered: o.units_offered,
      unitsFunded: o.units_funded,
      createdAt: o.created_at,
      planEn: plan?.name_en ?? "",
      planBn: plan?.name_bn ?? plan?.name_en ?? "",
      planStatus: plan?.status ?? null,
      unitPrice: Number(plan?.unit_price ?? 0),
      durationMonths: plan?.duration_months ?? null,
      roiMin: Number(plan?.estimated_roi_min ?? 0),
      roiMax: Number(plan?.estimated_roi_max ?? 0),
      categoryEn: plan?.livestock_categories?.name_en ?? null,
      categoryBn: plan?.livestock_categories?.name_bn ?? plan?.livestock_categories?.name_en ?? null,
      districtEn: plan?.districts?.name_en ?? null,
      districtBn: plan?.districts?.name_bn ?? plan?.districts?.name_en ?? null,
    },
    interests: ((interestRows ?? []) as unknown as InterestRow[]).map((i) => ({
      id: i.id,
      reference: i.reference,
      status: i.status,
      units: i.requested_units,
      name: i.investor?.full_name ?? i.guest_name ?? null,
      guest: !i.investor,
      createdAt: i.created_at,
    })),
    batches: await batchSummaries((batchRows ?? []).map((b) => b.id), "steward"),
  });
}
