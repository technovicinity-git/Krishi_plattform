import { requireAdmin } from "@/lib/admin/current-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PlanForm } from "@/components/admin/PlanForm";
import { BackLink } from "@/components/ui/BackLink";

export default async function NewPlanPage() {
  await requireAdmin();
  const db = createAdminClient();

  const { data: categories } = await db
    .from("livestock_categories")
    .select("id, name_en, name_bn, is_active")
    .order("sort_order", { ascending: true });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackLink href="/hadiana-console/plans" localized={false}>Back to Plans</BackLink>
        <h1 className="font-serif text-[28px] leading-tight text-ink">
          Create Investment Plan
        </h1>
      </div>

      <PlanForm
        mode="create"
        categories={categories ?? []}
      />
    </div>
  );
}