import { requireMobileUser, json, localeOf, translators, timelineText } from "@/lib/mobile/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { investmentRoleFor } from "@/lib/investments/access";
import { getInvestmentDetail } from "@/lib/investments/detail";
import { totalLossBlocker } from "@/lib/investments/total-loss";
import { getReviewForInvestment } from "@/lib/reviews";
import { getBatchMonthlyPay } from "@/lib/investments/monthly-pay";
import { getCapitalSpent } from "@/lib/investments/spending";
import { requestHeadroom } from "@/lib/investments/settlement";

export const runtime = "nodejs";

/**
 * One batch with everything its screen needs: money, sale and settlement,
 * animals, fund requests, expenses and the timeline (text in the app's
 * language). `viewerRole` tells the app which actions to offer; the action
 * APIs check everything again.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireMobileUser();
  if (user instanceof Response) return user;
  const { id } = await params;

  const access = await investmentRoleFor(user, id);
  if (!access) return json({ error: "Not found" }, 404);
  const inv = await getInvestmentDetail(id);
  if (!inv) return json({ error: "Not found" }, 404);

  const t = await translators(localeOf(request));
  const updates = inv.updates.map((u) => {
    const text = timelineText(t, { title: u.title, body: u.body, metadata: u.i18n ? { i18n: u.i18n } : null });
    return {
      id: u.id,
      type: u.updateType,
      title: text.title,
      body: text.body,
      amount: u.amount,
      photoUrl: u.photoUrl,
      authorRole: u.authorRole,
      superseded: u.superseded,
      createdAt: u.createdAt,
    };
  });

  // Where the farmer sends money (sale money, or unspent funds on a total loss).
  const needsAccounts = access.role === "farmer" && inv.sale?.status === "awaiting_remittance";
  const { data: accountRows } = needsAccounts
    ? await createAdminClient()
        .from("platform_accounts")
        .select("id, method, provider, account_name, account_number, branch_name")
        .eq("is_active", true)
    : { data: [] };

  const lossBlocker =
    access.role === "steward"
      ? totalLossBlocker({
          stage: inv.currentStage,
          animalStatuses: inv.animals.map((a) => a.status),
          pendingFundRequests: inv.fundRequests.filter((r) => r.status === "pending").length,
          saleStatus: inv.sale?.status ?? null,
        })
      : "not_steward";

  // Investors rate the steward once the batch is settled (POST /api/reviews).
  const review = access.role === "investor" ? await getReviewForInvestment(id) : null;

  // The steward's own monthly pay for this batch.
  const pay = access.role === "steward" ? await getBatchMonthlyPay(id) : null;
  const monthlyPay =
    pay && (pay.rate || pay.payments.length > 0)
      ? {
          rate: pay.rate,
          start: pay.start,
          started: pay.started,
          sentMonths: pay.sentMonths,
          sentTotal: pay.sentTotal,
          dueMonths: pay.due.length,
          dueTotal: pay.due.reduce((s, d) => s + d.amount, 0),
          nextDueAt: pay.rate ? pay.nextDueAt : null,
          payments: pay.payments.map((p) => ({
            monthNo: p.monthNo,
            periodStart: p.periodStart,
            periodEnd: p.periodEnd,
            amount: p.amount,
            status: p.status,
            atSettlement: p.atSettlement,
          })),
          settled: pay.settled,
        }
      : null;

  // Farmer: what is left of the batch's money (same rules as the purchase and
  // fund request APIs), and the steward's phone to call them.
  let budget: { requestLeft: number; purchaseMax: number } | null = null;
  let stewardPhone: string | null = null;
  if (access.role === "farmer") {
    const capital = Number(inv.amount ?? 0);
    const [spent, { data: steward }] = await Promise.all([
      getCapitalSpent(id, { includePending: true }),
      createAdminClient().from("users").select("phone").eq("id", inv.steward.id).maybeSingle(),
    ]);
    budget = {
      requestLeft: requestHeadroom(capital, spent),
      purchaseMax: Math.max(0, capital - spent.otherRequests),
    };
    stewardPhone = steward?.phone ?? null;
  }

  // Phone numbers only for the people who need to call each other.
  const showPhones = access.role !== "investor";
  return json({
    ...inv,
    updates,
    viewerRole: access.role,
    investor: { ...inv.investor, phone: access.role === "steward" ? inv.investor.phone : null },
    farmer: inv.farmer ? { ...inv.farmer, phone: showPhones ? inv.farmer.phone : null } : null,
    steward: { ...inv.steward, phone: stewardPhone },
    budget,
    sale: inv.sale
      ? { ...inv.sale, buyerPhone: access.role === "investor" ? null : inv.sale.buyerPhone }
      : null,
    platformAccounts: (accountRows ?? []).map((a) => ({
      id: a.id,
      method: a.method,
      provider: a.provider,
      accountName: a.account_name,
      accountNumber: a.account_number,
      branchName: a.branch_name,
    })),
    review,
    monthlyPay,
    canReview: access.role === "investor" && inv.currentStage === "settled",
    canCloseTotalLoss: lossBlocker === null,
    totalLossBlocker: lossBlocker === "not_steward" ? null : lossBlocker,
  });
}
