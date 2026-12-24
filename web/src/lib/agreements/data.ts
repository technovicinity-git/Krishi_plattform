import { createAdminClient } from "@/lib/supabase/admin";
import { getInvestmentDetail } from "@/lib/investments/detail";
import type { Person, ProjectAgreementInput, SupervisorAgreementInput } from "./content";

/**
 * Loads the details printed on the agreements. Server-only. Anything not on
 * record is left empty and prints as a blank line to complete by hand.
 */

const clean = (v: unknown): string => (typeof v === "string" ? v.trim() : v == null ? "" : String(v));

export const bdt = (n: number) => `BDT ${Math.round(n).toLocaleString("en-IN")}`;

export function agreementDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function addMonths(iso: string, months: number): string {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}

/** Short, stable account number shown on agreements (from the user's id). */
export function accountId(userId: string): string {
  return `HAD-${userId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

interface PlaceNames {
  thana?: { name_en: string } | null;
  district?: { name_en: string } | null;
  division?: { name_en: string } | null;
}

function place(parts: Array<string | null | undefined>): string {
  return parts.map(clean).filter(Boolean).join(", ");
}

function payoutLine(w: Record<string, string | null> | null): string {
  if (!w) return "";
  if (w.method === "bank") {
    return place([
      w.bank_name,
      w.bank_account_number ? `A/C ${w.bank_account_number}` : null,
      w.bank_branch,
      w.account_holder_name,
    ]);
  }
  return place([w.mfs_provider ? w.mfs_provider.toUpperCase() : null, w.mobile_number, w.account_holder_name]);
}

/** A person's details from their account, KYC and payout preference. */
export async function personFor(userId: string | null | undefined): Promise<Person & { location: string }> {
  const empty = {
    name: "",
    nid: "",
    address: "",
    permanentAddress: "",
    phone: "",
    email: "",
    accountId: "",
    payout: "",
    fatherOrHusband: "",
    location: "",
  };
  if (!userId) return empty;
  const db = createAdminClient();
  const [user, kyc, pay] = await Promise.all([
    db.from("users").select("id, full_name, phone, email").eq("id", userId).maybeSingle(),
    db
      .from("kyc_profiles")
      .select(
        "full_name, nid_number, present_address, permanent_address, address_line, thana:thanas(name_en), district:districts(name_en), division:divisions(name_en)",
      )
      .eq("user_id", userId)
      .maybeSingle(),
    db.from("withdrawal_preferences").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  const u = user.data;
  const k = kyc.data as (Record<string, string | null> & PlaceNames) | null;
  const location = k ? place([k.address_line, k.thana?.name_en, k.district?.name_en, k.division?.name_en]) : "";
  return {
    name: clean(k?.full_name) || clean(u?.full_name),
    nid: clean(k?.nid_number),
    address: clean(k?.present_address) || location,
    permanentAddress: clean(k?.permanent_address),
    phone: clean(u?.phone),
    email: clean(u?.email),
    accountId: accountId(userId),
    payout: payoutLine(pay.data as Record<string, string | null> | null),
    fatherOrHusband: "",
    location,
  };
}

/** Everything the investor, farmer and supervisor documents of one investment need. */
export async function projectAgreementInput(investmentId: string): Promise<ProjectAgreementInput | null> {
  const inv = await getInvestmentDetail(investmentId);
  if (!inv) return null;
  const db = createAdminClient();
  const [row, plan, investor, farmer] = await Promise.all([
    db.from("investments").select("monthly_pay_start").eq("id", investmentId).maybeSingle(),
    db
      .from("steward_plan_offerings")
      .select("plan:investment_plans(animal_age_en)")
      .eq("id", inv.offering.id)
      .maybeSingle(),
    personFor(inv.investor.id),
    inv.farmer ? personFor(inv.farmer.id) : Promise.resolve(null),
  ]);

  const unique = (xs: Array<string | null>) => [...new Set(xs.map(clean).filter(Boolean))].join(", ");
  const animals = inv.animals;
  const purchaseDates = animals.map((a) => a.purchasedAt).filter((d): d is string => !!d).sort();
  const commencement = (row.data?.monthly_pay_start as string | null) ?? null;
  const o = inv.offering;
  const age = clean((plan.data?.plan as { animal_age_en?: string | null } | null)?.animal_age_en);
  const s = inv.settlement;

  return {
    reference: `HAD-AGR-${inv.reference}`,
    effectiveDate: agreementDate(inv.createdAt),
    issuedOn: agreementDate(new Date().toISOString()),
    investor: { ...investor, name: investor.name || clean(inv.investor.fullName) },
    farmer: farmer ? { ...farmer, name: farmer.name || clean(inv.farmer?.fullName) } : null,
    supervisorName: clean(inv.steward.fullName),
    project: {
      projectId: inv.reference,
      plan: o.planNameEn,
      animalType: o.categoryName,
      breed: unique(animals.map((a) => a.breed)),
      age,
      gender: unique(animals.map((a) => a.sex)),
      animals: String(animals.length || inv.units),
      earTags: unique(animals.map((a) => a.earTag || a.tag)),
      purchaseBudget: bdt(o.animalAllocation * inv.units),
      actualPurchase: inv.stats.purchaseCost > 0 ? bdt(inv.stats.purchaseCost) : "",
      careAllowance: bdt(o.careAllocation * inv.units),
      totalDeposited: bdt(inv.amount),
      unspent: s ? bdt(Math.max(0, s.capital - s.fundsReleased)) : "",
      purchaseDate: agreementDate(purchaseDates[0]),
      farmLocation: farmer?.location || clean(o.districtName),
      duration: `${o.durationMonths} months`,
      commencement: agreementDate(commencement),
      expectedCompletion: commencement ? agreementDate(addMonths(commencement, o.durationMonths)) : "",
    },
  };
}

/** The supervisor's appointment agreement, from their profile and current work. */
export async function supervisorAgreementInput(userId: string): Promise<SupervisorAgreementInput | null> {
  const db = createAdminClient();
  const { data: user } = await db
    .from("users")
    .select("id, role, created_at")
    .eq("id", userId)
    .maybeSingle();
  if (!user || user.role !== "steward") return null;

  const [person, profile, farmers, offerings] = await Promise.all([
    personFor(userId),
    db
      .from("steward_profiles")
      .select("upazila, district:districts(name_en), division:divisions(name_en)")
      .eq("user_id", userId)
      .maybeSingle(),
    db.from("users").select("id", { count: "exact", head: true }).eq("role", "farmer").eq("assigned_steward_id", userId),
    db.from("steward_plan_offerings").select("id").eq("steward_id", userId),
  ]);
  const offeringIds = (offerings.data ?? []).map((o) => o.id as string);
  const projects = offeringIds.length
    ? await db.from("investments").select("id", { count: "exact", head: true }).in("offering_id", offeringIds)
    : { count: 0 };

  const prof = profile.data as ({ upazila: string | null } & PlaceNames) | null;
  return {
    reference: `HAD-AGR-SUP-${accountId(userId).slice(4)}`,
    effectiveDate: agreementDate(user.created_at as string),
    issuedOn: agreementDate(new Date().toISOString()),
    supervisor: person,
    supervisorId: person.accountId,
    area: prof ? place([prof.upazila, prof.district?.name_en, prof.division?.name_en]) : "",
    appointmentDate: agreementDate(user.created_at as string),
    farmers: String(farmers.count ?? 0),
    projects: String(projects.count ?? 0),
  };
}
