import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { CreateFarmerForm } from "@/components/steward/CreateFarmerForm";
import { BackLink } from "@/components/ui/BackLink";
import { PageHeader } from "@/components/dashboard/ui";

export default async function NewFarmerPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const t = await getTranslations("app.stewardFarmer");

  // Thanas are loaded per district by the form (/api/locations/thanas).
  const db = createAdminClient();
  const [{ data: divisions }, { data: districts }] = await Promise.all([
    db.from("divisions").select("id, name_en, name_bn").order("sort_order"),
    db.from("districts").select("id, division_id, name_en, name_bn").order("sort_order"),
  ]);

  return (
    <div className="flex w-full max-w-[720px] flex-col gap-6">
      <PageHeader back={<BackLink href="/steward/farmers">{t("back")}</BackLink>} title={t("addTitle")} />

      <CreateFarmerForm divisions={divisions ?? []} districts={districts ?? []} />
    </div>
  );
}
