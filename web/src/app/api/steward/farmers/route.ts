import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/auth/current-user";
import { toE164, isValidBDPhone } from "@/lib/auth/phone";
import { generateOtp, hashOtp, getActivationExpiry } from "@/lib/auth/otp";
import { showOtpOnScreen } from "@/lib/auth/dev-flags";

export const runtime = "nodejs";

const schema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().refine(isValidBDPhone, "Invalid phone number"),
  nidNumber: z
    .string()
    .trim()
    .regex(/^\d{10,17}$/, "NID number must be 10–17 digits"),
  // The website sends the address as division → district → thana plus a
  // village/road line; older app versions send presentAddress as free text.
  divisionId: z.string().uuid().optional(),
  districtId: z.string().uuid().optional(),
  thanaId: z.string().uuid().optional(),
  addressLine: z.string().trim().min(2, "Enter the village or road").max(300).optional(),
  presentAddress: z.string().trim().min(5).max(500).optional(),
}).refine((d) => (d.thanaId && d.districtId && d.divisionId && d.addressLine) || d.presentAddress, {
  message: "Choose the division, district and thana, and enter the village or road",
});

type Place = { id: string; name_en: string; name_bn: string | null };

/** Checks the thana is in the district and the district in the division. */
async function resolvePlace(divisionId: string, districtId: string, thanaId: string) {
  const db = createAdminClient();
  const [{ data: division }, { data: district }, { data: thana }] = await Promise.all([
    db.from("divisions").select("id, name_en, name_bn").eq("id", divisionId).maybeSingle(),
    db.from("districts").select("id, name_en, name_bn, division_id").eq("id", districtId).maybeSingle(),
    db.from("thanas").select("id, name_en, name_bn, district_id").eq("id", thanaId).maybeSingle(),
  ]);
  if (!division || !district || !thana) return null;
  if (district.division_id !== division.id || thana.district_id !== district.id) return null;
  return { division: division as Place, district: district as Place, thana: thana as Place };
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "steward") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const { divisionId, districtId, thanaId, addressLine } = parsed.data;
    let address: {
      present_address: string;
      division_id?: string;
      district_id?: string;
      thana_id?: string;
      address_line?: string;
    };
    if (divisionId && districtId && thanaId && addressLine) {
      const place = await resolvePlace(divisionId, districtId, thanaId);
      if (!place) {
        return NextResponse.json({ error: "Choose a valid division, district and thana" }, { status: 400 });
      }
      address = {
        // Full address as text, in English like the rest of the stored data.
        present_address: [addressLine, place.thana.name_en, place.district.name_en, place.division.name_en].join(", "),
        division_id: divisionId,
        district_id: districtId,
        thana_id: thanaId,
        address_line: addressLine,
      };
    } else {
      address = { present_address: parsed.data.presentAddress! };
    }

    const e164 = toE164(parsed.data.phone);
    const admin = createAdminClient();

    // Phone must be unique
    const { data: existing } = await admin
      .from("users")
      .select("id")
      .eq("phone", e164)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "A user with this phone number already exists." },
        { status: 409 },
      );
    }

    // Create farmer account (no password — farmer sets it during activation)
    const { data: farmer, error: insertError } = await admin
      .from("users")
      .insert({
        role: "farmer",
        full_name: parsed.data.fullName,
        phone: e164,
        status: "pending_activation",
        created_by: user.id,
        assigned_steward_id: user.id,
      })
      .select("id")
      .single();

    if (insertError || !farmer) {
      console.error("[steward/farmers] insert failed:", insertError);
      return NextResponse.json(
        { error: "Failed to create farmer account" },
        { status: 500 },
      );
    }

    // Store KYC draft — will be completed during activation
    const { error: kycError } = await admin.from("kyc_profiles").insert({
      user_id: farmer.id,
      status: "not_started",
      nid_number: parsed.data.nidNumber,
      ...address,
    });
    if (kycError) console.error("[steward/farmers] kyc insert failed:", kycError);

    // Generate activation OTP
    const otp = generateOtp();
    const codeHash = await hashOtp(otp);
    const expiresAt = getActivationExpiry();

    await admin.from("otp_codes").insert({
      phone: e164,
      code_hash: codeHash,
      purpose: "signup",
      expires_at: expiresAt.toISOString(),
    });

    if (showOtpOnScreen()) {
      await admin.from("dev_otps").insert({ phone: e164, otp });
      console.log(`[DEV] Farmer activation OTP for ${e164}: ${otp}`);
    }

    // TODO: send SMS to farmer with activation link + OTP

    return NextResponse.json({ success: true, farmerId: farmer.id, ...(showOtpOnScreen() ? { devOtp: otp } : {}) });
  } catch (err) {
    console.error("[steward/farmers] unexpected:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}