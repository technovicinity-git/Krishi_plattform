import { getCurrentUser } from "@/lib/auth/current-user";
import { getCurrentAdmin } from "@/lib/admin/current-admin";
import { investmentRoleFor } from "@/lib/investments/access";
import { projectAgreementInput } from "@/lib/agreements/data";
import { farmerAgreement, investorAgreement, supervisorProjectRecord } from "@/lib/agreements/content";
import { agreementResponse } from "@/lib/agreements/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Party = "investor" | "farmer" | "supervisor";
const PARTIES: Party[] = ["investor", "farmer", "supervisor"];

/**
 * GET ?party=investor|farmer|supervisor — the agreement of one investment,
 * filled from the records: the Investor agreement with its Schedule A, the
 * Farmer agreement with Schedules A and B, or the Supervisor's Project
 * Assignment Record (Schedule B). Each person gets only their own; admins
 * any of the three.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asked = new URL(request.url).searchParams.get("party") as Party | null;

  let party: Party;
  const admin = await getCurrentAdmin();
  if (admin) {
    if (!asked || !PARTIES.includes(asked)) return Response.json({ error: "Choose a party" }, { status: 400 });
    party = asked;
  } else {
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const access = await investmentRoleFor(user, id);
    if (!access) return Response.json({ error: "Investment not found" }, { status: 404 });
    const own: Party = access.role === "steward" ? "supervisor" : access.role;
    if (asked && asked !== own) return Response.json({ error: "Forbidden" }, { status: 403 });
    party = own;
  }

  const input = await projectAgreementInput(id);
  if (!input) return Response.json({ error: "Investment not found" }, { status: 404 });
  if (party === "farmer" && !input.farmer) {
    return Response.json({ error: "No farmer is assigned to this batch yet" }, { status: 409 });
  }

  const doc =
    party === "investor"
      ? investorAgreement(input)
      : party === "farmer"
        ? farmerAgreement(input)
        : supervisorProjectRecord(input);
  return agreementResponse(doc, input.project.projectId);
}
