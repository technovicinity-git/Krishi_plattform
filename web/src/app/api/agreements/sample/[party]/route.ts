import {
  EMPTY_PERSON,
  EMPTY_PROJECT,
  farmerAgreement,
  investorAgreement,
  supervisorAgreement,
  type ProjectAgreementInput,
} from "@/lib/agreements/content";
import { agreementResponse } from "@/lib/agreements/respond";

export const runtime = "nodejs";

/**
 * GET — a blank Investor, Farmer or Supervisor agreement, so people can read
 * it before signing up (linked from the plan pages). No personal data.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ party: string }> }) {
  const { party } = await params;
  const blank: ProjectAgreementInput = {
    reference: "",
    effectiveDate: "",
    issuedOn: "",
    investor: EMPTY_PERSON,
    farmer: EMPTY_PERSON,
    supervisorName: "",
    project: EMPTY_PROJECT,
  };
  if (party === "investor") return agreementResponse(investorAgreement(blank), "hadiana");
  if (party === "farmer") return agreementResponse(farmerAgreement(blank), "hadiana");
  if (party === "supervisor") {
    return agreementResponse(
      supervisorAgreement({
        reference: "",
        effectiveDate: "",
        issuedOn: "",
        supervisor: EMPTY_PERSON,
        supervisorId: "",
        area: "",
        appointmentDate: "",
        farmers: "",
        projects: "",
      }),
      "hadiana",
    );
  }
  return Response.json({ error: "Not found" }, { status: 404 });
}
