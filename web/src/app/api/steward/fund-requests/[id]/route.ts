import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/auth/current-user";
import { notify } from "@/lib/notifications/notify";
import { timeline } from "@/lib/investments/timeline";
import { getCapitalSpent } from "@/lib/investments/spending";

export const runtime = "nodejs";

const schema = z.object({
  action: z.enum(["approve", "reject"]),
  reason: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "steward") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const db = createAdminClient();

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  // Fetch request and verify ownership via investment -> offering -> steward
  const { data: fundReq } = await db
    .from("fund_requests")
    .select(`
      id, investment_id, amount, purpose, status, reference, farmer_id,
      investment:investments!investment_id (
        offering:steward_plan_offerings!offering_id ( steward_id )
      )
    `)
    .eq("id", id)
    .maybeSingle();

  if (!fundReq) return NextResponse.json({ error: "Request not found" }, { status: 404 });
  
  const stewardId = (
    fundReq.investment as unknown as { offering: { steward_id: string } | null } | null
  )?.offering?.steward_id;
  if (stewardId !== user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (fundReq.status !== "pending") {
    return NextResponse.json({ error: "Request already processed" }, { status: 400 });
  }

  const isApproved = parsed.data.action === "approve";

  // Unspent money the farmer already holds for this batch covers the request
  // first; only the rest is new money (credited to the wallet by a trigger).
  const amount = Number(fundReq.amount);
  const fromUnspent = isApproved
    ? Math.min(amount, (await getCapitalSpent(fundReq.investment_id)).leftover)
    : 0;
  const newMoney = Math.round((amount - fromUnspent) * 100) / 100;

  // Update request (only while still pending, so a double tap can't approve twice)
  const { data: updated, error } = await db
    .from("fund_requests")
    .update({
      from_unspent: fromUnspent,
      status: isApproved ? "approved" : "rejected",
      rejection_reason: isApproved ? null : (parsed.data.reason || "No reason provided"),
      reviewed_at: new Date().toISOString(),
      reviewed_by: user.id,
    })
    .eq("id", id)
    .eq("status", "pending")
    .select("id");

  if (error) return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  if (!updated?.length) return NextResponse.json({ error: "Request already processed" }, { status: 400 });

  // Log to timeline
  await db.from("investment_updates").insert({
    investment_id: fundReq.investment_id,
    author_id: user.id,
    author_role: "steward",
    update_type: isApproved ? "fund_disbursed" : "note",
    title: isApproved ? `Funds Approved: ${fundReq.purpose.replace(/_/g, " ")}` : `Fund Request Rejected`,
    body: isApproved
      ? `Approved ৳${amount.toLocaleString("en-IN")} for ${fundReq.purpose}.` +
        (fromUnspent > 0
          ? ` ৳${fromUnspent.toLocaleString("en-IN")} comes from unspent money already with the farmer; ৳${newMoney.toLocaleString("en-IN")} sent to the wallet.`
          : "")
      : `Rejected request for ${fundReq.purpose}. Reason: ${parsed.data.reason || "None"}`,
    amount: isApproved ? fundReq.amount : null,
    metadata: {
      i18n: isApproved
        ? timeline("fund_approved", {
            amount,
            purpose: fundReq.purpose,
            ...(fromUnspent > 0 ? { fromUnspent, newMoney } : {}),
          })
        : timeline("fund_rejected", { amount: Number(fundReq.amount), purpose: fundReq.purpose, reason: parsed.data.reason || "—" }),
    },
  });

  await notify(
    isApproved ? "fund_approved" : "fund_rejected",
    { userId: fundReq.farmer_id, href: `/farmer/investments/${fundReq.investment_id}` },
    {
      reference: fundReq.reference,
      amount: Number(fundReq.amount),
      reason: isApproved ? undefined : parsed.data.reason || undefined,
    },
  );

  return NextResponse.json({ success: true, fromUnspent, newMoney });
}