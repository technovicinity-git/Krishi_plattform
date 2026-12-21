import Link from "next/link";
import { requireAdmin } from "@/lib/admin/current-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { planImageUrl } from "@/lib/admin/plan-helpers";
import { formatBDT } from "@/lib/utils";
import { EmptyState, PageHeader, RowAction, RowActions } from "@/components/dashboard/ui";

const STATUS_STYLE: Record<string, string> = {
  draft: "bg-stone text-ink-muted",
  open: "bg-[#E8F0EA] text-green-deep",
  coming_soon: "bg-[#FEF6E5] text-[#C48A2E]",
  fully_funded: "bg-brand-tint text-brand",
  closed: "bg-stone text-ink-muted",
};

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  open: "Open",
  coming_soon: "Coming Soon",
  fully_funded: "Fully Funded",
  closed: "Closed",
};

interface Aggregate {
  offeringCount: number;
  approvedOfferingCount: number;
  totalOffered: number;
  totalFunded: number;
}

export default async function AdminPlansPage() {
  await requireAdmin();
  const db = createAdminClient();

  const { data: plans, error: plansError } = await db
    .from("investment_plans")
    .select(
      "id, slug, name_en, status, unit_price, image_path, created_at, category_id",
    )
    .order("created_at", { ascending: false });

  if (plansError) {
    console.error("[admin/plans] list query error:", plansError);
  }

  const categoryIds = [...new Set((plans ?? []).map((p) => p.category_id))];
  const planIds = (plans ?? []).map((p) => p.id);

  const { data: categories } = categoryIds.length
    ? await db.from("livestock_categories").select("id, name_en").in("id", categoryIds)
    : { data: [] as { id: string; name_en: string }[] };

  const { data: offerings } = planIds.length
    ? await db
        .from("steward_plan_offerings")
        .select("plan_id, units_offered, units_funded, status, districts ( name_en )")
        .in("plan_id", planIds)
    : { data: [] };

  // Batches per plan (in progress / all), for the "Batches" column.
  const { data: batchRows } = planIds.length
    ? await db
        .from("investments")
        .select("current_stage, offering:steward_plan_offerings!offering_id!inner ( plan_id )")
        .in("offering.plan_id", planIds)
    : { data: [] };
  const batches = new Map<string, { active: number; total: number }>();
  for (const b of batchRows ?? []) {
    const planId = (b.offering as unknown as { plan_id: string } | null)?.plan_id;
    if (!planId) continue;
    const cur = batches.get(planId) ?? { active: 0, total: 0 };
    cur.total += 1;
    if (b.current_stage !== "settled") cur.active += 1;
    batches.set(planId, cur);
  }

  const catMap = new Map((categories ?? []).map((c) => [c.id, c.name_en]));
  // Districts of each plan's live offerings (location is per offering).
  const distMap = new Map<string, string[]>();
  for (const o of (offerings ?? []) as unknown as { plan_id: string; status: string; districts: { name_en: string } | null }[]) {
    const name = o.districts?.name_en;
    if (!name || o.status === "closed" || o.status === "rejected") continue;
    const list = distMap.get(o.plan_id) ?? [];
    if (!list.includes(name)) list.push(name);
    distMap.set(o.plan_id, list);
  }

  const aggMap = new Map<string, Aggregate>();
  for (const o of (offerings ?? []) as unknown as { plan_id: string; units_offered: number; units_funded: number; status: string }[]) {
    const cur = aggMap.get(o.plan_id) ?? {
      offeringCount: 0,
      approvedOfferingCount: 0,
      totalOffered: 0,
      totalFunded: 0,
    };
    cur.offeringCount += 1;
    if (o.status === "approved") {
      cur.approvedOfferingCount += 1;
      cur.totalOffered += o.units_offered;
      cur.totalFunded += o.units_funded;
    }
    aggMap.set(o.plan_id, cur);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <PageHeader
          title={<>Investment Plans</>}
          description={<>Plans shown on the public site. Total: {plans?.length ?? 0}</>}
        />
        <Link
          href="/hadiana-console/plans/new"
          className="inline-flex h-[42px] items-center justify-center rounded-[8px] bg-brand px-5 text-[13px] font-bold text-white hover:bg-brand-hover"
        >
          + Create Plan
        </Link>
      </div>

      {!plans || plans.length === 0 ? (
        <EmptyState title={<>No plans yet. Click <strong>Create Plan</strong> to add the first one.</>} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border-light bg-white">
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-border-light bg-cream">
              <tr>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.02em] text-ink-muted">
                  Plan
                </th>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.02em] text-ink-muted">
                  Category
                </th>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.02em] text-ink-muted">
                  Location
                </th>
                <th className="px-5 py-3 text-right text-[11px] font-bold uppercase tracking-[0.02em] text-ink-muted">
                  Unit Price
                </th>
                <th className="px-5 py-3 text-center text-[11px] font-bold uppercase tracking-[0.02em] text-ink-muted">
                  Offerings
                </th>
                <th className="px-5 py-3 text-center text-[11px] font-bold uppercase tracking-[0.02em] text-ink-muted">
                  Batches
                </th>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.02em] text-ink-muted">
                  Status
                </th>
                <th className="px-5 py-3 text-right text-[11px] font-bold uppercase tracking-[0.02em] text-ink-muted">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => {
                const statusStyle = STATUS_STYLE[plan.status] ?? STATUS_STYLE.draft;
                const thumbUrl = planImageUrl(plan.image_path);
                const agg = aggMap.get(plan.id);
                const approved = agg?.approvedOfferingCount ?? 0;

                return (
                  <tr
                    key={plan.id}
                    className="border-b border-border-light last:border-b-0 hover:bg-cream/60"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {thumbUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbUrl}
                            alt={plan.name_en}
                            className="h-10 w-14 rounded-[4px] border border-border-light object-cover"
                          />
                        ) : (
                          <div className="h-10 w-14 rounded-[4px] border border-dashed border-border-light bg-stone" />
                        )}
                        <div className="flex flex-col">
                          <span className="text-[13px] font-semibold text-ink">
                            {plan.name_en}
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted">
                            {plan.slug}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-[12px] text-ink-secondary">
                      {catMap.get(plan.category_id) ?? "—"}
                    </td>
                    <td className="px-5 py-3 text-[12px] text-ink-secondary">
                      {distMap.get(plan.id)?.join(", ") || "—"}
                    </td>
                    <td className="px-5 py-3 text-right text-[13px] font-semibold text-ink">
                      {formatBDT(Number(plan.unit_price))}
                    </td>
                    <td className="px-5 py-3 text-center text-[12px]">
                      {approved > 0 ? (
                        <span className="text-ink-secondary">
                          <span className="font-semibold text-ink">{approved}</span> approved
                          {agg ? (
                            <span className="block text-[10px] text-ink-muted">
                              {agg.totalFunded} / {agg.totalOffered} units funded
                            </span>
                          ) : null}
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold uppercase text-brand">
                          None — hidden
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-center text-[12px]">
                      {batches.get(plan.id) ? (
                        <Link
                          href={`/hadiana-console/investments?view=all&plan=${plan.id}`}
                          className="font-semibold text-brand hover:underline"
                        >
                          {batches.get(plan.id)!.active} in progress
                          <span className="block text-[10px] font-normal text-ink-muted">
                            {batches.get(plan.id)!.total} total
                          </span>
                        </Link>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center rounded-[4px] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.02em] ${statusStyle}`}
                      >
                        {STATUS_LABEL[plan.status] ?? plan.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <RowActions>
                        {batches.get(plan.id) && (
                          <RowAction href={`/hadiana-console/investments?view=all&plan=${plan.id}`} icon="chart">
                            Progress
                          </RowAction>
                        )}
                        <RowAction href={`/hadiana-console/plans/${plan.id}`} icon="edit">
                          Edit
                        </RowAction>
                      </RowActions>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}