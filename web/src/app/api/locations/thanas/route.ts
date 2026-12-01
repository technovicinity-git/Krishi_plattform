import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/** Thanas (upazilas) of one district, for address pickers. Public reference data. */
export async function GET(request: Request) {
  const district = new URL(request.url).searchParams.get("district") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(district)) {
    return NextResponse.json({ error: "district is required" }, { status: 400 });
  }
  const { data } = await createAdminClient()
    .from("thanas")
    .select("id, name_en, name_bn")
    .eq("district_id", district)
    .order("sort_order")
    .order("name_en");
  return NextResponse.json(
    { thanas: (data ?? []).map((t) => ({ id: t.id, nameEn: t.name_en, nameBn: t.name_bn ?? t.name_en })) },
    { headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
