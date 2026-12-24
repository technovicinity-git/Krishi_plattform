import { getCurrentUser } from "@/lib/auth/current-user";
import { getCurrentAdmin } from "@/lib/admin/current-admin";
import { supervisorAgreementInput } from "@/lib/agreements/data";
import { supervisorAgreement } from "@/lib/agreements/content";
import { agreementResponse } from "@/lib/agreements/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET — the signed-in supervisor's Supervisor Appointment and Service
 * Agreement (with Schedule A), filled from their profile. Admins pass ?user=.
 */
export async function GET(request: Request) {
  const admin = await getCurrentAdmin();
  let userId: string;
  if (admin) {
    const asked = new URL(request.url).searchParams.get("user");
    if (!asked) return Response.json({ error: "Choose a supervisor" }, { status: 400 });
    userId = asked;
  } else {
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "steward") return Response.json({ error: "Forbidden" }, { status: 403 });
    userId = user.id;
  }

  const input = await supervisorAgreementInput(userId);
  if (!input) return Response.json({ error: "Supervisor not found" }, { status: 404 });
  return agreementResponse(supervisorAgreement(input), input.supervisorId);
}
